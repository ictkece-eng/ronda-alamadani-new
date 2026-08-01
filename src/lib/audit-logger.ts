import { collection, addDoc } from 'firebase/firestore';


export async function logAdminActivity(
    db: any,
    adminName: string,
    action: string,
    details: string
) {
    if (!db) return;
    try {
        await addDoc(collection(db, 'auditLogs'), {
            adminName,
            action,
            details,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error("Failed to log activity:", error);
    }
}
