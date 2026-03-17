import { PrintLog, Worker } from '../types';

const API_BASE_URL = '/api/notify';

export const sendEmail = async (to: string, subject: string, text: string, html?: string) => {
  try {
    const response = await fetch(`${API_BASE_URL}/email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ to, subject, text, html }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to send email');
    }

    const result = await response.json();
    if (result.simulated) {
      console.info('Simulation Mode:', result.message);
      // Optional: You could trigger a UI toast here if you had a global toast system
    }
    return result;
  } catch (error) {
    console.error('Error sending email:', error);
    throw error;
  }
};

export const sendWhatsApp = async (to: string, message: string) => {
  try {
    const response = await fetch(`${API_BASE_URL}/whatsapp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ to, message }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to send WhatsApp message');
    }

    const result = await response.json();
    if (result.simulated) {
      console.info('Simulation Mode:', result.message);
    }
    return result;
  } catch (error) {
    console.error('Error sending WhatsApp message:', error);
    throw error;
  }
};

export const notifyAdmin = async (type: 'PRINT' | 'UPDATE' | 'REPORT', data: any) => {
  const adminEmail = 'sonata2bit@gmail.com';
  const adminWhatsApp = '+8562078938888';

  let subject = '';
  let message = '';

  if (type === 'PRINT') {
    const log = data as PrintLog;
    subject = `New Card Printed: ${log.workerName}`;
    message = `New Card Printed:\nWorker: ${log.workerName} (ID: ${log.workerId})\nTechnician: ${log.technicianName}\nDate: ${log.printDate}`;
  } else if (type === 'UPDATE') {
    const worker = data as Worker;
    subject = `Worker Updated: ${worker.fullName}`;
    message = `Worker Updated:\nName: ${worker.fullName} (ID: ${worker.id})\nStatus: ${worker.status}\nUpdated at: ${new Date().toLocaleString()}`;
  } else if (type === 'REPORT') {
    subject = `Daily Report: ${new Date().toLocaleDateString()}`;
    message = `Daily Report Generated.\nTotal Prints: ${data.totalPrints}\nTotal Revenue: ${data.totalRevenue}`;
    if (data.aiSummary) {
        message += `\n\n--- AI Summary ---\n${data.aiSummary}`;
    }
  }

  // Send Email
  await sendEmail(adminEmail, subject, message, `<p>${message.replace(/\n/g, '<br>')}</p>`);

  // Send WhatsApp
  await sendWhatsApp(adminWhatsApp, message);
};
