import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { getMessaging } from "firebase-admin/messaging";
import * as admin from "firebase-admin";

admin.initializeApp();

// Trigger cuando se crea un recordatorio
export const onReminderCreate = onDocumentCreated("reminders/{reminderId}", async (event) => {
  const reminder = event.data?.data();

  if (!reminder) return;

  // Aquí debes traer los tokens de tus usuarios (guardados en Firestore o en otra colección)
  const tokens = reminder.tokens || []; // 👈 asegúrate de tener un array de FCM tokens

  if (tokens.length === 0) return;

  const message = {
    notification: {
      title: "📌 Nuevo recordatorio creado",
      body: reminder.title || "Se creó un recordatorio",
    },
    tokens: tokens, // 👈 este debe ser un array de strings (tokens)
  };

  try {
    const res = await getMessaging().sendEachForMulticast(message);
    const success = res.responses.filter((r) => r.success).length;
    const failed = res.responses.length - success;

    console.log(`✅ Notificaciones enviadas: ${success}, ❌ Fallidas: ${failed}`);
  } catch (err) {
    console.error("Error enviando notificación", err);
  }
});
