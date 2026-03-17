import React, { useState, useRef, useEffect } from 'react';
import { Worker, Employer } from '../types';
import { Camera, Save, Sparkles, Loader2, X, Calendar, MapPin, Building2, ChevronDown, RefreshCw, Map, Globe, Home, Phone, Wand2, UploadCloud } from 'lucide-react';
import { extractPassportData, processWorkerPhoto } from '../services/geminiService';
import { compressImage } from '../utils/imageUtils';
import Tesseract from 'tesseract.js';
import { auth, db } from '../firebase';
import { doc, getDoc, setDoc, updateDoc, deleteField } from 'firebase/firestore';
import { useAuth } from '../AuthContext';
import { stripUndefined } from '../services/firebaseService';

// Updated Mock Data for SALAVAN Province Only (Worker Address)
const LOCATION_DATA: Record<string, string[]> = {
  "ເມືອງສາລະວັນ (Saravan)": [
    "ບ້ານນາໄຊ (Naxay)", "ບ້ານໂພນແກ້ວ (Phonkeo)", "ບ້ານວັດກາງ (Watkang)", "ບ້ານນາຄົກ (Nakhok)", "ບ້ານໂພນສະຫວັນ"
  ],
  "ເມືອງຕາໂອ້ຍ (Ta Oi)": [
    "ບ້ານກະຈຽງ", "ບ້ານລະແບງ", "ບ້ານຊ່ວງ", "ຕົວເມືອງຕາໂອ້ຍ"
  ],
  "ເມືອງຕຸ້ມລານ (Toumlan)": [
    "ບ້ານນາເລັ່ງ", "ບ້ານຫີນຫົວເສືອ", "ບ້ານຕຸ້ມລານເກົ່າ"
  ],
  "ເມືອງລະຄອນເພັງ (Lakhonepheng)": [
    "ບ້ານຫົວຂົວ", "ບ້ານນາມະໂນ", "ບ້ານດົງໜອງຄຳ", "ເຂດຕະຫຼາດ"
  ],
  "ເມືອງວາປີ (Vapy)": [
    "ບ້ານໜອງບົວ", "ບ້ານນາກະທິງ", "ບ້ານແກ້ງໂດນ"
  ],
  "ເມືອງຄົງເຊໂດນ (Khongxedone)": [
    "ບ້ານຄຳທອງ", "ບ້ານນາມ່ວງ", "ບ້ານດອນພອກ"
  ],
  "ເມືອງເລົ່າງາມ (Lao Ngam)": [
    "ບ້ານດົງ", "ບ້ານນ້ຳທ່ຽງ", "ບ້ານຫ້ວຍນ້ຳໃສ"
  ],
  "ເມືອງສະໝ້ວຍ (Samuoi)": [
    "ບ້ານອາຊິງ", "ບ້ານຕາຢະ", "ຊາຍແດນ"
  ]
};

// Database of Provinces by Country (For Birth Province Auto-Complete)
const PROVINCES_BY_COUNTRY: Record<string, string[]> = {
    "LAOS": [
        "Vientiane Capital", "Phongsaly", "Luang Namtha", "Oudomxay", "Bokeo", 
        "Luang Prabang", "Houaphanh", "Xayabury", "Xieng Khouang", "Vientiane Province", 
        "Borikhamxay", "Khammouane", "Savannakhet", "Salavan", "Sekong", 
        "Champasak", "Attapeu", "Xaysomboun"
    ],
    "VIETNAM": [
        "Nghe An", "Ha Tinh", "Quang Binh", "Thanh Hoa", "Hanoi", "Ho Chi Minh City", 
        "Da Nang", "Quang Tri", "Hue", "Hai Phong", "Bac Ninh", "Hai Duong", "Nam Dinh",
        "Thai Binh", "Vinh Phuc", "Bac Giang"
    ],
    "CHINA": [
        "Yunnan", "Hunan", "Sichuan", "Guangxi", "Guangdong", "Beijing", "Shanghai", 
        "Chongqing", "Guizhou", "Fujian", "Zhejiang", "Jiangsu"
    ],
    "THAILAND": [
        "Ubon Ratchathani", "Nong Khai", "Mukdahan", "Bangkok", "Chiang Mai", 
        "Khon Kaen", "Udon Thani", "Nakhon Phanom", "Chiang Rai"
    ],
    "CAMBODIA": [
        "Phnom Penh", "Siem Reap", "Stung Treng", "Battambang", "Preah Sihanouk", "Kampong Cham"
    ],
    "MYANMAR": [
        "Yangon", "Mandalay", "Naypyidaw", "Shan State", "Kachin State", "Kayin State", 
        "Rakhine State", "Mon State", "Bago", "Sagaing"
    ]
};

// Predefined Nationalities for Dropdown
const PREDEFINED_NATIONALITIES = [
    { value: "VIETNAM", label: "ຫວຽດນາມ (Vietnam)" },
    { value: "CHINA", label: "ຈີນ (China)" },
    { value: "THAILAND", label: "ໄທ (Thailand)" },
    { value: "MYANMAR", label: "ມຽນມາ (Myanmar)" },
    { value: "CAMBODIA", label: "ກຳປູເຈຍ (Cambodia)" },
    { value: "LAOS", label: "ລາວ (Laos)" }
];

// Predefined Occupations
const PREDEFINED_OCCUPATIONS = [
    "ກໍ່ສ້າງ (Construction)",
    "ກະສິກຳ (Agriculture)",
    "ບໍລິການ (Service)",
    "ຄ້າຂາຍ (Trading)",
    "ອຸດສາຫະກຳ (Industry)",
    "ຊ່າງສ້ອມແປງ (Technician)",
    "ພະນັກງານທົ່ວໄປ (General Worker)"
];

// Predefined Positions
const PREDEFINED_POSITIONS = [
    "ກຳມະກອນ (Laborer)",
    "ຫົວໜ້າຄຸ້ມຄອງ (Supervisor)",
    "ຊ່າງເຕັກນິກ (Technician)",
    "ພະນັກງານຂາຍ (Salesperson)",
    "ຜູ້ຊ່ວຍ (Assistant)",
    "ພໍ່ຄົວ/ແມ່ຄົວ (Cook)",
    "ພະນັກງານທຳຄວາມສະອາດ (Cleaner)"
];

// Helper to normalize country names for matching
const normalizeCountry = (input: string): string => {
    const upper = input.toUpperCase().trim();
    if (upper === "LAO PDR" || upper === "LAO") return "LAOS";
    if (upper === "VIET NAM" || upper === "VN") return "VIETNAM";
    if (upper === "PRC" || upper === "CN") return "CHINA";
    if (upper === "THAI") return "THAILAND";
    if (upper === "MM" || upper === "BURMA") return "MYANMAR";
    return upper;
};

interface WorkerFormProps {
  initialData?: Worker | null;
  onSubmit: (worker: Omit<Worker, 'id' | 'status'>) => void;
  onCancel: () => void;
  employers: Employer[]; 
}

export const WorkerForm: React.FC<WorkerFormProps> = ({ initialData, onSubmit, onCancel, employers }) => {
  const [loading, setLoading] = useState(false);
  const [photoProcessing, setPhotoProcessing] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [passportPreview, setPassportPreview] = useState<string | null>(null);
  const [isProcessingSlip, setIsProcessingSlip] = useState(false);
  
  const [duration, setDuration] = useState('12'); 
  
  // Manual entry states
  const [isManualDistrict, setIsManualDistrict] = useState(false);
  const [isManualWorkPlace, setIsManualWorkPlace] = useState(false);
  const [isManualEmployer, setIsManualEmployer] = useState(false);
  const [isManualBirthProvince, setIsManualBirthProvince] = useState(false);
  const [isManualNationality, setIsManualNationality] = useState(false);
  const [isManualOccupation, setIsManualOccupation] = useState(false);
  const [isManualPosition, setIsManualPosition] = useState(false);

  const { currentUser } = useAuth();
  const [isDraftLoading, setIsDraftLoading] = useState(!initialData);
  const [formData, setFormData] = useState({
    fullName: initialData?.fullName || '',
    gender: initialData?.gender || 'Male' as 'Male' | 'Female',
    passportNumber: initialData?.passportNumber || '',
    nationality: initialData?.nationality || '',
    dateOfBirth: initialData?.dateOfBirth || '',
    birthProvince: initialData?.birthProvince || '', 
    occupation: initialData?.occupation || '',
    employer: initialData?.employer || '',
    position: initialData?.position || '',
    workPlace: initialData?.workPlace || '',
    district: initialData?.district || '',
    lessorName: initialData?.lessorName || '', 
    lessorPhone: initialData?.lessorPhone || '', 
    paidOfficialFee: initialData?.paidOfficialFee || 0,
    paidServiceFee: initialData?.paidServiceFee || 0,
    issueDate: initialData?.issueDate || new Date().toISOString().split('T')[0],
    expiryDate: initialData?.expiryDate || '',
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const passportInputRef = useRef<HTMLInputElement>(null);
  const slipInputRef = useRef<HTMLInputElement>(null);

  // Load draft from Firestore
  useEffect(() => {
    const loadDraft = async () => {
      if (initialData) return;
      const uid = currentUser?.uid;
      if (!uid) {
        return; // Wait for auth to initialize
      }
      try {
        const docRef = doc(db, 'drafts', uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists() && docSnap.data().worker) {
          const draftData = docSnap.data().worker;
          setFormData(draftData.formData || draftData);
          if (draftData.photoPreview) setPhotoPreview(draftData.photoPreview);
          if (draftData.passportPreview) setPassportPreview(draftData.passportPreview);
        }
      } catch (e) {
        console.error("Error loading draft", e);
      } finally {
        setIsDraftLoading(false);
      }
    };
    loadDraft();
  }, [initialData, currentUser]);

  // Auto-save draft to Firestore
  useEffect(() => {
    if (initialData || isDraftLoading) return;
    const uid = currentUser?.uid;
    if (!uid) return;

    const saveDraft = async () => {
      try {
        const docRef = doc(db, 'drafts', uid);
        await setDoc(docRef, stripUndefined({ 
          worker: {
            formData,
            photoPreview,
            passportPreview
          } 
        }), { merge: true });
      } catch (e) {
        console.error("Error saving draft", e);
      }
    };

    const timeoutId = setTimeout(saveDraft, 1000); // 1s debounce
    return () => clearTimeout(timeoutId);
  }, [formData, photoPreview, passportPreview, initialData, isDraftLoading, currentUser]);

  // Load initial data if editing
  useEffect(() => {
    if (initialData) {
        setFormData({
            fullName: initialData.fullName,
            gender: initialData.gender,
            passportNumber: initialData.passportNumber,
            nationality: initialData.nationality,
            dateOfBirth: initialData.dateOfBirth,
            birthProvince: initialData.birthProvince || '',
            occupation: initialData.occupation || '',
            employer: initialData.employer,
            position: initialData.position,
            workPlace: initialData.workPlace || '',
            district: initialData.district || '',
            lessorName: initialData.lessorName || '',
            lessorPhone: initialData.lessorPhone || '',
            paidOfficialFee: initialData.paidOfficialFee || 0,
            paidServiceFee: initialData.paidServiceFee || 0,
            issueDate: initialData.issueDate,
            expiryDate: initialData.expiryDate,
        });
        setPhotoPreview(initialData.photoUrl);

        // Check dropdowns logic
        const districts = Object.keys(LOCATION_DATA);
        if (initialData.district && !districts.includes(initialData.district)) {
            setIsManualDistrict(true);
        }

        const employerExists = employers.some(e => e.companyName === initialData.employer);
        if (initialData.employer && !employerExists) {
            setIsManualEmployer(true);
        }

        // Check Nationality Logic
        const normalizedInitNat = normalizeCountry(initialData.nationality);
        const isPredefined = PREDEFINED_NATIONALITIES.some(n => n.value === normalizedInitNat);
        if (initialData.nationality && !isPredefined) {
            setIsManualNationality(true);
        }

        // Check Birth Province Logic
        const provinceList = PROVINCES_BY_COUNTRY[normalizedInitNat];
        if (initialData.birthProvince && provinceList && !provinceList.includes(initialData.birthProvince)) {
             setIsManualBirthProvince(true);
        } else if (initialData.birthProvince && !provinceList) {
             setIsManualBirthProvince(true);
        }

        // Check Occupation Logic
        if (initialData.occupation && !PREDEFINED_OCCUPATIONS.includes(initialData.occupation)) {
            setIsManualOccupation(true);
        }

        // Check Position Logic
        if (initialData.position && !PREDEFINED_POSITIONS.includes(initialData.position)) {
            setIsManualPosition(true);
        }
    }
  }, [initialData, employers]);

  // Auto-calculate expiry date
  useEffect(() => {
    if (formData.issueDate) {
      const issue = new Date(formData.issueDate);
      const months = parseInt(duration);
      const expiry = new Date(issue);
      expiry.setMonth(issue.getMonth() + months);
      
      const newExpiry = expiry.toISOString().split('T')[0];
      
      if (formData.expiryDate !== newExpiry && !initialData) {
         setFormData(prev => ({ ...prev, expiryDate: newExpiry }));
      } else if (formData.expiryDate !== newExpiry && initialData) {
           setFormData(prev => ({ ...prev, expiryDate: newExpiry }));
      }
    }
  }, [formData.issueDate, duration, initialData]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    // Note: Nationality changes via dropdown are handled by handleNationalityChange
  };

  const handleNationalityChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
      const value = e.target.value;
      if (value === 'OTHER') {
          setIsManualNationality(true);
          setFormData(prev => ({ ...prev, nationality: '', birthProvince: '' }));
          setIsManualBirthProvince(true); // Default to manual birth province for unknown country
      } else {
          setIsManualNationality(false);
          setFormData(prev => ({ ...prev, nationality: value, birthProvince: '' }));
          setIsManualBirthProvince(false); // Reset to allow auto-province if available
      }
  };

  // Special handler for Birth Province Dropdown
  const handleBirthProvinceChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
      const value = e.target.value;
      if (value === 'OTHER') {
          setIsManualBirthProvince(true);
          setFormData(prev => ({ ...prev, birthProvince: '' }));
      } else {
          setFormData(prev => ({ ...prev, birthProvince: value }));
      }
  };

  const handleDistrictChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
      const value = e.target.value;
      if (value === 'OTHER') {
          setIsManualDistrict(true);
          setFormData(prev => ({ ...prev, district: '', workPlace: '' }));
      } else {
          setFormData(prev => ({ ...prev, district: value, workPlace: '' }));
      }
  };

  const handleWorkPlaceChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
      const value = e.target.value;
      if (value === 'OTHER') {
          setIsManualWorkPlace(true);
          setFormData(prev => ({ ...prev, workPlace: '' }));
      } else {
          setFormData(prev => ({ ...prev, workPlace: value }));
      }
  };

  const handleEmployerChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    if (value === 'OTHER') {
        setIsManualEmployer(true);
        setFormData(prev => ({ ...prev, employer: '' }));
    } else {
        setFormData(prev => ({ ...prev, employer: value }));
    }
  };

  const handleOccupationChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    if (value === 'OTHER') {
        setIsManualOccupation(true);
        setFormData(prev => ({ ...prev, occupation: '' }));
    } else {
        setFormData(prev => ({ ...prev, occupation: value }));
    }
  };

  const handlePositionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    if (value === 'OTHER') {
        setIsManualPosition(true);
        setFormData(prev => ({ ...prev, position: '' }));
    } else {
        setFormData(prev => ({ ...prev, position: value }));
    }
  };

  const handleGenericFileUpload = (e: React.ChangeEvent<HTMLInputElement>, setPreview: (val: string) => void) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const compressed = await compressImage(reader.result as string, 800, 800, 0.7);
        setPreview(compressed);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleEnhancePhoto = async () => {
    if (!photoPreview) return;
    setPhotoProcessing(true);
    try {
        const enhancedPhoto = await processWorkerPhoto(photoPreview);
        setPhotoPreview(enhancedPhoto);
    } catch (e) {
        alert("Failed to process photo: " + e);
    } finally {
        setPhotoProcessing(false);
    }
  };

  const cropImageFromBoundingBox = (base64Image: string, box: { ymin: number, xmin: number, ymax: number, xmax: number }): Promise<string> => {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            
            if (!ctx) {
                resolve(base64Image); 
                return;
            }
            const x = box.xmin * img.width;
            const y = box.ymin * img.height;
            const width = (box.xmax - box.xmin) * img.width;
            const height = (box.ymax - box.ymin) * img.height;
            
            // Refined padding: More space at the top for hair, and wider for shoulders
            const paddingTop = height * 1.0; // 100% of face height above
            const paddingBottom = height * 0.6; // 60% of face height below
            const paddingX = width * 0.8; // 80% of face width on each side
            
            const safeX = Math.max(0, x - paddingX);
            const safeY = Math.max(0, y - paddingTop);
            
            // Calculate width and height while staying within image bounds
            const targetW = width + (paddingX * 2);
            const targetH = height + paddingTop + paddingBottom;
            
            const finalW = Math.min(img.width - safeX, targetW);
            const finalH = Math.min(img.height - safeY, targetH);
            
            canvas.width = finalW;
            canvas.height = finalH;
            ctx.drawImage(img, safeX, safeY, finalW, finalH, 0, 0, finalW, finalH);
            resolve(canvas.toDataURL('image/jpeg', 0.8));
        };
        img.src = base64Image;
    });
  };

  const handlePassportUploadAndScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setLoading(true);
      const reader = new FileReader();
      
      reader.onloadend = async () => {
        const base64String = reader.result as string;
        const compressedPassport = await compressImage(base64String, 1200, 1200, 0.7);
        setPassportPreview(compressedPassport);
        
        const base64Data = compressedPassport.split(',')[1];
        
        try {
          const extracted = await extractPassportData(base64Data);
          
          let resolvedNationality: string | undefined = undefined;
          let newIsManualNat = false;

          // Try to match extracted nationality to dropdown
          if (extracted.nationality) {
              const norm = normalizeCountry(extracted.nationality);
              const isPredefined = PREDEFINED_NATIONALITIES.some(n => n.value === norm);
              if (isPredefined) {
                  resolvedNationality = norm;
                  newIsManualNat = false;
              } else {
                  resolvedNationality = extracted.nationality.toUpperCase();
                  newIsManualNat = true;
              }
          }

          setIsManualNationality(newIsManualNat);
          
          setFormData(prev => ({
            ...prev,
            fullName: extracted.fullName || prev.fullName,
            passportNumber: extracted.passportNumber || prev.passportNumber,
            nationality: resolvedNationality !== undefined ? resolvedNationality : prev.nationality,
            dateOfBirth: extracted.dateOfBirth || prev.dateOfBirth,
            gender: extracted.gender || prev.gender,
            birthProvince: extracted.birthProvince || prev.birthProvince, 
          }));

          // Reset manual flags if AI finds matching data
          if (extracted.nationality && !newIsManualNat) {
              setIsManualBirthProvince(false);
          }

          if (extracted.faceBoundingBox) {
            const croppedPhoto = await cropImageFromBoundingBox(compressedPassport, extracted.faceBoundingBox);
            setPhotoPreview(croppedPhoto);
            
            // Automatically trigger AI Suit enhancement for a professional look
            setPhotoProcessing(true);
            try {
                const enhanced = await processWorkerPhoto(croppedPhoto);
                setPhotoPreview(enhanced);
            } catch (err) {
                console.error("Auto-enhance failed", err);
            } finally {
                setPhotoProcessing(false);
            }
          }

        } catch (error) {
          alert('Failed to scan passport fully. Please check details manually.');
        } finally {
          setLoading(false);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSlipUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsProcessingSlip(true);
      try {
        const result = await Tesseract.recognize(file, 'eng+lao', {
          logger: m => console.log(m)
        });
        
        // Extract numbers from text
        const text = result.data.text;
        const numbers = text.match(/\d{1,3}(?:,\d{3})*(?:\.\d+)?/g);
        
        if (numbers && numbers.length > 0) {
          // Parse numbers, remove commas
          const parsedNumbers = numbers.map(n => parseFloat(n.replace(/,/g, ''))).filter(n => !isNaN(n) && n > 1000);
          
          // Sort descending to find the largest amounts (usually the total or fees)
          parsedNumbers.sort((a, b) => b - a);
          
          if (parsedNumbers.length > 0) {
            // Assume the largest is the official fee, or if there are two, distribute them
            const officialFee = parsedNumbers[0] || 0;
            const serviceFee = parsedNumbers.length > 1 ? parsedNumbers[1] : 0;
            
            setFormData(prev => ({
              ...prev,
              paidOfficialFee: officialFee,
              paidServiceFee: serviceFee
            }));
            
            alert(`ດຶງຂໍ້ມູນສຳເລັດ: ຄ່າທຳນຽມ ${officialFee.toLocaleString()} ກີບ, ຄ່າບໍລິການ ${serviceFee.toLocaleString()} ກີບ`);
          } else {
            alert('ບໍ່ພົບຕົວເລກຈຳນວນເງິນໃນສະລິບ');
          }
        } else {
          alert('ບໍ່ພົບຕົວເລກໃນສະລິບ');
        }
      } catch (error) {
        console.error('Error processing slip:', error);
        alert('ເກີດຂໍ້ຜິດພາດໃນການອ່ານສະລິບ');
      } finally {
        setIsProcessingSlip(false);
        if (slipInputRef.current) {
          slipInputRef.current.value = '';
        }
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log("handleSubmit called, formData:", formData);
    if (!initialData) {
      const uid = currentUser?.uid;
      if (uid) {
        try {
          const docRef = doc(db, 'drafts', uid);
          await updateDoc(docRef, { worker: deleteField() });
        } catch (e) {
          console.error("Error clearing draft", e);
        }
      }
    }
    console.log("Calling onSubmit...");
    onSubmit({
      ...formData,
      photoUrl: photoPreview || 'https://picsum.photos/200/300',
    });
    console.log("onSubmit called.");
  };

  const getAvailableVillages = () => {
      if (!formData.district || isManualDistrict) return [];
      return LOCATION_DATA[formData.district] || [];
  };

  // Get Provinces based on Nationality
  const getAvailableBirthProvinces = () => {
      const normalizedNat = normalizeCountry(formData.nationality);
      return PROVINCES_BY_COUNTRY[normalizedNat] || [];
  };

  const availableBirthProvinces = getAvailableBirthProvinces();
  const showBirthProvinceDropdown = availableBirthProvinces.length > 0 && !isManualBirthProvince;

  return (
    <div className="p-3 md:p-5 w-full max-w-6xl mx-auto bg-white rounded-xl shadow-sm border border-gray-100">
      <div className="flex justify-between items-center mb-4 border-b pb-2">
        <h2 className="text-xl font-bold text-gray-800">
            {initialData ? 'ແກ້ໄຂຂໍ້ມູນແຮງງານ' : 'ລົງທະບຽນແຮງງານໃໝ່'}
        </h2>
        <button onClick={onCancel} className="text-gray-400 hover:text-gray-600">
            <X size={20} />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        
        {/* Left Column: Photos (3 cols) */}
        <div className="md:col-span-3 space-y-4">
            
            {/* 1. Worker Photo (Primary) */}
            <div className="bg-gray-50 p-3 rounded-xl border border-gray-200">
                <label className="block text-xs font-bold text-gray-800 mb-2">ຮູບແຮງງານ</label>
                <div 
                    className="aspect-[3/4] w-28 mx-auto bg-white rounded-lg border-2 border-dashed border-gray-300 flex flex-col items-center justify-center cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition overflow-hidden relative"
                    onClick={() => fileInputRef.current?.click()}
                >
                    {photoPreview ? (
                        <div className="relative w-full h-full group">
                             {/* Changed object-cover to object-top to ensure head isn't cut off if image is too tall */}
                             <img src={photoPreview} alt="Preview" className="w-full h-full object-cover object-top" />
                             <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
                                <p className="text-white text-xs font-medium flex items-center gap-1">
                                    <Camera size={14} /> ປ່ຽນຮູບໃໝ່
                                </p>
                             </div>
                        </div>
                    ) : (
                        <>
                            <Camera className="w-8 h-8 text-gray-400 mb-2" />
                            <span className="text-xs text-gray-500">ຄິກເພື່ອອັບໂຫລດ</span>
                        </>
                    )}
                    <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={(e) => handleGenericFileUpload(e, setPhotoPreview)} />
                </div>
                
                {/* AI Enhance Actions */}
                {photoPreview && (
                  <div className="mt-2 grid grid-cols-1 gap-1">
                     <button
                        type="button"
                        onClick={handleEnhancePhoto}
                        disabled={photoProcessing}
                        className="w-full py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 transition disabled:bg-indigo-300"
                     >
                        {photoProcessing ? (
                          <>
                             <Loader2 size={10} className="animate-spin" />
                             ກຳລັງແຕ່ງ...
                          </>
                        ) : (
                          <>
                             <Wand2 size={10} />
                             AI ຊຸດສູດ
                          </>
                        )}
                     </button>
                  </div>
                )}
            </div>

            {/* Passport Scan */}
            <div 
                className={`p-2 rounded-lg border border-dashed flex items-center justify-center cursor-pointer transition relative overflow-hidden
                    ${loading ? 'bg-purple-100 border-purple-300' : 'bg-purple-50 border-purple-300 hover:bg-purple-100'}`}
                onClick={() => !loading && passportInputRef.current?.click()}
            >
                {loading ? (
                    <div className="flex flex-col items-center py-1">
                         <Loader2 className="w-5 h-5 text-purple-600 animate-spin mb-0.5" />
                         <span className="text-[10px] text-purple-700">ກຳລັງວິເຄາະ...</span>
                    </div>
                ) : (
                    <div className="flex items-center">
                        <Sparkles className="w-4 h-4 text-purple-600 mr-1.5" />
                        <div className="text-left">
                             <span className="block text-xs text-purple-700 font-bold">ສະແກນພາສປອດ</span>
                        </div>
                    </div>
                )}
                <input type="file" ref={passportInputRef} className="hidden" accept="image/*" onChange={handlePassportUploadAndScan} disabled={loading} />
            </div>
            
            <div className="bg-yellow-50 p-2 rounded-lg border border-yellow-200 text-[10px] text-yellow-800">
              <p>ໝາຍເຫດ: AI ຈະຕັດຮູບໃບໜ້າ ແລະ ດຶງຂໍ້ມູນຈາກພາສປອດ.</p>
            </div>
        </div>

        {/* Right Column: Form Data (8 cols) */}
        <div className="md:col-span-8">
            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">ຊື່ ແລະ ນາມສະກຸນ (Full Name)</label>
                        <input
                            required
                            name="fullName"
                            value={formData.fullName}
                            onChange={handleInputChange}
                            type="text"
                            className="w-full px-3 py-1.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
                            placeholder="e.g. JOHN DOE"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">ເພດ (Gender)</label>
                        <select
                            required
                            name="gender"
                            value={formData.gender}
                            onChange={handleInputChange}
                            className="w-full px-3 py-1.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
                        >
                            <option value="Male">ຊາຍ (Male)</option>
                            <option value="Female">ຍິງ (Female)</option>
                        </select>
                    </div>
                    <div>
                        <div className="flex justify-between items-center mb-1">
                            <label className="block text-sm font-medium text-gray-700">ອາຊີບ (Occupation)</label>
                            {isManualOccupation && (
                                <button 
                                    type="button" 
                                    onClick={() => { setIsManualOccupation(false); setFormData(prev => ({...prev, occupation: ''})); }}
                                    className="text-[10px] text-blue-600 hover:underline flex items-center gap-1"
                                >
                                    <RefreshCw size={10} /> ກັບໄປເລືອກ (Reset)
                                </button>
                            )}
                        </div>
                        {isManualOccupation ? (
                            <input
                                required
                                name="occupation"
                                value={formData.occupation}
                                onChange={handleInputChange}
                                type="text"
                                className="w-full px-3 py-1.5 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition"
                                placeholder="ພິມອາຊີບເອງ..."
                            />
                        ) : (
                            <div className="relative">
                                <select
                                    required
                                    name="occupation"
                                    value={formData.occupation}
                                    onChange={handleOccupationChange}
                                    className="w-full px-3 py-1.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none appearance-none"
                                >
                                    <option value="">-- ເລືອກອາຊີບ (Select Occupation) --</option>
                                    {PREDEFINED_OCCUPATIONS.map(occ => (
                                        <option key={occ} value={occ}>{occ}</option>
                                    ))}
                                    <option value="OTHER">++ ອື່ນໆ / ພິມເອງ (Other) ++</option>
                                </select>
                                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none w-4 h-4" />
                            </div>
                        )}
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">ເລກທີໜັງສືຜ່ານແດນ (Passport No)</label>
                        <input
                            required
                            name="passportNumber"
                            value={formData.passportNumber}
                            onChange={handleInputChange}
                            type="text"
                            className="w-full px-3 py-1.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
                            placeholder="e.g. A12345678"
                        />
                    </div>
                    
                    {/* Nationality Dropdown */}
                    <div>
                        <div className="flex justify-between items-center mb-1">
                            <label className="block text-sm font-medium text-gray-700 flex items-center gap-1">
                                <Globe size={14} /> ສັນຊາດ (Nationality)
                            </label>
                            {isManualNationality && (
                                <button 
                                    type="button" 
                                    onClick={() => { setIsManualNationality(false); setFormData(prev => ({...prev, nationality: ''})); }}
                                    className="text-[10px] text-blue-600 hover:underline flex items-center gap-1"
                                >
                                    <RefreshCw size={10} /> ກັບໄປເລືອກ (Reset)
                                </button>
                            )}
                        </div>
                        
                        {isManualNationality ? (
                             <input
                                required
                                name="nationality"
                                value={formData.nationality}
                                onChange={handleInputChange}
                                type="text"
                                className="w-full px-4 py-2 border border-blue-300 bg-white rounded-lg focus:ring-2 focus:ring-blue-500 outline-none uppercase"
                                placeholder="ພິມສັນຊາດ (e.g. FRENCH)..."
                            />
                        ) : (
                            <div className="relative">
                                <select
                                    required
                                    name="nationality"
                                    value={normalizeCountry(formData.nationality)}
                                    onChange={handleNationalityChange}
                                    className="w-full px-3 py-1.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none appearance-none"
                                >
                                    <option value="">-- ເລືອກສັນຊາດ (Select Nationality) --</option>
                                    {PREDEFINED_NATIONALITIES.map(nat => (
                                        <option key={nat.value} value={nat.value}>{nat.label}</option>
                                    ))}
                                    <option value="OTHER">++ ອື່ນໆ (Other) ++</option>
                                </select>
                                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none w-4 h-4" />
                            </div>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">ວັນເດືອນປີເກີດ (Date of Birth)</label>
                        <input
                            required
                            name="dateOfBirth"
                            value={formData.dateOfBirth}
                            onChange={handleInputChange}
                            type="date"
                            className="w-full px-3 py-1.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
                        />
                    </div>

                     {/* Birth Province: Dynamic Dropdown */}
                     <div>
                        <div className="flex justify-between items-center mb-1">
                            <label className="block text-sm font-medium text-gray-700 flex items-center gap-1">
                                <Map size={14} /> ແຂວງເກີດ (Birth Province)
                            </label>
                            {isManualBirthProvince && (
                                <button 
                                    type="button" 
                                    onClick={() => { setIsManualBirthProvince(false); setFormData(prev => ({...prev, birthProvince: ''})); }}
                                    className="text-[10px] text-blue-600 hover:underline flex items-center gap-1"
                                >
                                    <RefreshCw size={10} /> ກັບໄປເລືອກ (Reset)
                                </button>
                            )}
                        </div>

                        {showBirthProvinceDropdown ? (
                            <div className="relative">
                                <select
                                    required
                                    name="birthProvince"
                                    value={formData.birthProvince}
                                    onChange={handleBirthProvinceChange}
                                    className="w-full px-3 py-1.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none appearance-none bg-blue-50/30"
                                >
                                    <option value="">-- ເລືອກແຂວງ ({normalizeCountry(formData.nationality)}) --</option>
                                    {availableBirthProvinces.map(p => (
                                        <option key={p} value={p}>{p}</option>
                                    ))}
                                    <option value="OTHER">++ ອື່ນໆ / ພິມເອງ (Other) ++</option>
                                </select>
                                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none w-4 h-4" />
                            </div>
                        ) : (
                            <input
                                required
                                name="birthProvince"
                                value={formData.birthProvince}
                                onChange={handleInputChange}
                                type="text"
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
                                placeholder={availableBirthProvinces.length > 0 ? "ພິມຊື່ແຂວງ..." : "ກະລຸນາເລືອກສັນຊາດກ່ອນ ຫຼື ພິມເອງ"}
                            />
                        )}
                        {!isManualBirthProvince && availableBirthProvinces.length === 0 && formData.nationality && (
                            <p className="text-[10px] text-gray-400 mt-1">* ບໍ່ພົບຂໍ້ມູນແຂວງສຳລັບປະເທດນີ້, ກະລຸນາພິມໃສ່ເອງ.</p>
                        )}
                    </div>

                    {/* Employer Dropdown */}
                    <div>
                        <div className="flex justify-between items-center mb-1">
                            <label className="block text-sm font-medium text-gray-700">ນາຍຈ້າງ/ບໍລິສັດ (Employer)</label>
                            {isManualEmployer && (
                                <button 
                                    type="button" 
                                    onClick={() => setIsManualEmployer(false)}
                                    className="text-[10px] text-blue-600 hover:underline flex items-center gap-1"
                                >
                                    <RefreshCw size={10} /> ກັບໄປເລືອກ (Reset)
                                </button>
                            )}
                        </div>

                        {isManualEmployer ? (
                             <input
                                required
                                name="employer"
                                value={formData.employer}
                                onChange={handleInputChange}
                                type="text"
                                className="w-full px-4 py-2 border border-blue-300 bg-white rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                placeholder="ພິມຊື່ບໍລິສັດ/ນາຍຈ້າງ..."
                            />
                        ) : (
                            <div className="relative">
                                <select
                                    required
                                    name="employer"
                                    value={formData.employer}
                                    onChange={handleEmployerChange}
                                    className="w-full px-3 py-1.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none appearance-none"
                                >
                                    <option value="">-- ເລືອກຫົວໜ່ວຍ (Select Employer) --</option>
                                    {employers.map(emp => (
                                        <option key={emp.id} value={emp.companyName}>{emp.companyName}</option>
                                    ))}
                                    <option value="OTHER">++ ອື່ນໆ (Other) ++</option>
                                </select>
                                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none w-4 h-4" />
                            </div>
                        )}
                    </div>

                    <div>
                        <div className="flex justify-between items-center mb-1">
                            <label className="block text-sm font-medium text-gray-700">ຕຳແໜ່ງ (Position)</label>
                            {isManualPosition && (
                                <button 
                                    type="button" 
                                    onClick={() => { setIsManualPosition(false); setFormData(prev => ({...prev, position: ''})); }}
                                    className="text-[10px] text-blue-600 hover:underline flex items-center gap-1"
                                >
                                    <RefreshCw size={10} /> ກັບໄປເລືອກ (Reset)
                                </button>
                            )}
                        </div>
                        {isManualPosition ? (
                            <input
                                required
                                name="position"
                                value={formData.position}
                                onChange={handleInputChange}
                                type="text"
                                className="w-full px-3 py-1.5 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition"
                                placeholder="ພິມຕຳແໜ່ງເອງ..."
                            />
                        ) : (
                            <div className="relative">
                                <select
                                    required
                                    name="position"
                                    value={formData.position}
                                    onChange={handlePositionChange}
                                    className="w-full px-3 py-1.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none appearance-none"
                                >
                                    <option value="">-- ເລືອກຕຳແໜ່ງ (Select Position) --</option>
                                    {PREDEFINED_POSITIONS.map(pos => (
                                        <option key={pos} value={pos}>{pos}</option>
                                    ))}
                                    <option value="OTHER">++ ອື່ນໆ / ພິມເອງ (Other) ++</option>
                                </select>
                                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none w-4 h-4" />
                            </div>
                        )}
                    </div>
                    
                    {/* CASCADING DROPDOWN SECTION (SALAVAN ONLY) */}
                     <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* District */}
                        <div>
                            <div className="flex justify-between items-center mb-1">
                                <label className="block text-sm font-medium text-gray-700 flex items-center gap-1">
                                    <MapPin size={14} /> ເມືອງ (District)
                                </label>
                                {isManualDistrict && (
                                    <button 
                                        type="button" 
                                        onClick={() => setIsManualDistrict(false)}
                                        className="text-[10px] text-blue-600 hover:underline flex items-center gap-1"
                                    >
                                        <RefreshCw size={10} /> ກັບໄປເລືອກ (Reset)
                                    </button>
                                )}
                            </div>
                            
                            {isManualDistrict ? (
                                <input
                                    required
                                    name="district"
                                    value={formData.district}
                                    onChange={handleInputChange}
                                    type="text"
                                    placeholder="ພິມຊື່ເມືອງ..."
                                    className="w-full px-4 py-2 border border-blue-300 bg-white rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                />
                            ) : (
                                <div className="relative">
                                    <select
                                        required
                                        name="district"
                                        value={formData.district}
                                        onChange={handleDistrictChange}
                                        className="w-full px-3 py-1.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none appearance-none"
                                    >
                                        <option value="">-- ເລືອກເມືອງ (Select District) --</option>
                                        {Object.keys(LOCATION_DATA).map(dist => (
                                            <option key={dist} value={dist}>{dist}</option>
                                        ))}
                                        <option value="OTHER">++ ອື່ນໆ / ພິມເອງ (Other) ++</option>
                                    </select>
                                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none w-4 h-4" />
                                </div>
                            )}
                        </div>

                        {/* WorkPlace / Village */}
                        <div>
                            <div className="flex justify-between items-center mb-1">
                                <label className="block text-sm font-medium text-gray-700 flex items-center gap-1">
                                    <Building2 size={14} /> ສະຖານທີ່ເຮັດວຽກ/ບ້ານ (Work Place/Village)
                                </label>
                                {isManualWorkPlace && (
                                    <button 
                                        type="button" 
                                        onClick={() => setIsManualWorkPlace(false)}
                                        className="text-[10px] text-blue-600 hover:underline flex items-center gap-1"
                                    >
                                        <RefreshCw size={10} /> ກັບໄປເລືອກ (Reset)
                                    </button>
                                )}
                            </div>

                            {isManualWorkPlace || isManualDistrict ? (
                                <input
                                    required
                                    name="workPlace"
                                    value={formData.workPlace}
                                    onChange={handleInputChange}
                                    type="text"
                                    placeholder="ພິມຊື່ບ້ານ/ສະຖານທີ່..."
                                    className="w-full px-4 py-2 border border-blue-300 bg-white rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                />
                            ) : (
                                <div className="relative">
                                    <select
                                        required
                                        name="workPlace"
                                        value={formData.workPlace}
                                        onChange={handleWorkPlaceChange}
                                        disabled={!formData.district}
                                        className={`w-full px-3 py-1.5 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none appearance-none
                                            ${!formData.district ? 'bg-gray-100 text-gray-400 border-gray-200' : 'bg-white border-gray-300'}`}
                                    >
                                        <option value="">
                                            {!formData.district ? 'ກະລຸນາເລືອກເມືອງກ່ອນ' : '-- ເລືອກບ້ານ (Select Village) --'}
                                        </option>
                                        {getAvailableVillages().map(village => (
                                            <option key={village} value={village}>{village}</option>
                                        ))}
                                        {formData.district && <option value="OTHER">++ ອື່ນໆ / ພິມເອງ (Other) ++</option>}
                                    </select>
                                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none w-4 h-4" />
                                </div>
                            )}
                        </div>
                    </div>

                    {/* NEW: LESSOR INFORMATION */}
                    <div className="bg-orange-50 p-4 rounded-xl border border-orange-200 md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-orange-900 mb-1 flex items-center gap-1">
                                <Home size={14} /> ຊື່ເຈົ້າຂອງເຮືອນ/ສະຖານທີ່ (Lessor Name)
                            </label>
                            <input
                                name="lessorName"
                                value={formData.lessorName}
                                onChange={handleInputChange}
                                type="text"
                                className="w-full px-3 py-1.5 border border-orange-200 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none bg-white"
                                placeholder="ລະບຸຊື່ເຈົ້າຂອງເຮືອນເຊົ່າ..."
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-orange-900 mb-1 flex items-center gap-1">
                                <Phone size={14} /> ເບີໂທເຈົ້າຂອງສະຖານທີ່ (Lessor Phone)
                            </label>
                            <input
                                name="lessorPhone"
                                value={formData.lessorPhone}
                                onChange={handleInputChange}
                                type="text"
                                className="w-full px-3 py-1.5 border border-orange-200 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none bg-white"
                                placeholder="020 xxxx xxxx"
                            />
                        </div>
                         <p className="text-[10px] text-orange-700 md:col-span-2">
                            * ສຳລັບແຮງງານທີ່ມາຄ້າຂາຍ ຫຼື ເຊົ່າສະຖານທີ່, ກະລຸນາລະບຸຂໍ້ມູນຜູ້ໃຫ້ເຊົ່າໃຫ້ລະອຽດ.
                        </p>
                    </div>

                    {/* Duration Selection */}
                    <div className="bg-blue-50 p-4 rounded-lg border border-blue-100 col-span-1 md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-blue-900 mb-1">ກຳນົດເວລາ (Duration)</label>
                            <div className="relative">
                                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-blue-500 w-4 h-4" />
                                <select 
                                    value={duration}
                                    onChange={(e) => setDuration(e.target.value)}
                                    className="w-full pl-10 pr-4 py-2 border border-blue-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white text-blue-900 font-medium"
                                >
                                    <option value="3">3 ເດືອນ (3 Months)</option>
                                    <option value="6">6 ເດືອນ (6 Months)</option>
                                    <option value="12">1 ປີ (1 Year)</option>
                                </select>
                            </div>
                        </div>

                        {/* Payment Information */}
                        <div className="md:col-span-2 mt-4 pt-4 border-t border-gray-200">
                            <div className="flex items-center justify-between mb-3">
                                <h3 className="text-md font-bold text-gray-800 flex items-center gap-2">
                                    <span className="w-6 h-6 rounded-full bg-green-100 text-green-600 flex items-center justify-center text-sm">₭</span>
                                    ຂໍ້ມູນການຊຳລະເງິນ (Payment Info)
                                </h3>
                                <button
                                    type="button"
                                    onClick={() => slipInputRef.current?.click()}
                                    disabled={isProcessingSlip}
                                    className="flex items-center gap-2 px-3 py-1.5 bg-green-50 text-green-700 hover:bg-green-100 rounded-lg text-sm font-medium transition-colors border border-green-200"
                                >
                                    {isProcessingSlip ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        <UploadCloud className="w-4 h-4" />
                                    )}
                                    ອັບໂຫຼດສະລິບໂອນເງິນ
                                </button>
                                <input 
                                    type="file" 
                                    ref={slipInputRef} 
                                    className="hidden" 
                                    accept="image/*" 
                                    onChange={handleSlipUpload} 
                                    disabled={isProcessingSlip} 
                                />
                            </div>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">ຄ່າທຳນຽມ (Official Fee)</label>
                                    <div className="relative">
                                        <input
                                            name="paidOfficialFee"
                                            value={formData.paidOfficialFee}
                                            onChange={handleInputChange}
                                            type="number"
                                            className="w-full pl-3 pr-10 py-1.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none"
                                            placeholder="0"
                                        />
                                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">ກີບ</span>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">ຄ່າບໍລິການ (Service Fee)</label>
                                    <div className="relative">
                                        <input
                                            name="paidServiceFee"
                                            value={formData.paidServiceFee}
                                            onChange={handleInputChange}
                                            type="number"
                                            className="w-full pl-3 pr-10 py-1.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none"
                                            placeholder="0"
                                        />
                                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">ກີບ</span>
                                    </div>
                                </div>
                                <div className="md:col-span-2 bg-blue-50 p-3 rounded-lg border border-blue-200">
                                    <label className="block text-sm font-bold text-blue-800 mb-1">ລວມທັງໝົດ (Total Payment)</label>
                                    <div className="text-2xl font-black text-blue-900">
                                        {(Number(formData.paidOfficialFee) + Number(formData.paidServiceFee)).toLocaleString()} <span className="text-sm font-medium text-blue-700">ກີບ</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-blue-900 mb-1">ວັນທີອອກບັດ (Issue Date)</label>
                            <input
                                required
                                name="issueDate"
                                value={formData.issueDate}
                                onChange={handleInputChange}
                                type="date"
                                className="w-full px-3 py-1.5 border border-blue-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                            />
                        </div>

                        <div className="md:col-span-2 flex items-center gap-2 mt-2 pt-2 border-t border-blue-200">
                             <span className="text-sm text-blue-800">ວັນທີໝົດອາຍຸ (Expires):</span>
                             <span className="font-bold text-red-600 text-lg">{formData.expiryDate}</span>
                        </div>
                    </div>
                </div>

                <div className="flex gap-4 pt-6 mt-6 border-t">
                    <button
                        type="submit"
                        disabled={loading}
                        className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 px-6 rounded-lg font-medium shadow-sm transition flex items-center justify-center gap-2"
                    >
                        <Save size={20} />
                        {initialData ? 'ອັບເດດຂໍ້ມູນ (Update)' : 'ບັນທຶກຂໍ້ມູນ (Save Worker)'}
                    </button>
                    <button
                        type="button"
                        onClick={onCancel}
                        className="px-6 py-3 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition"
                    >
                        ຍົກເລີກ (Cancel)
                    </button>
                </div>
            </form>
        </div>
      </div>
    </div>
  );
};