import express from 'express';
import { body } from 'express-validator';
import { ContactMessage } from '../models/ContactMessage.js';
import { User } from '../models/User.js';
import { Notification } from '../models/Notification.js';
import { validate } from '../middleware/validate.js';
import { catchAsync } from '../utils/catchAsync.js';
import { sendEmail } from '../utils/sendEmail.js';

const router = express.Router();

router.post(
  '/',
  [
    body('name').isString().trim().isLength({ min: 2, max: 80 }),
    body('email').isEmail().normalizeEmail(),
    body('subject').isString().trim().isLength({ min: 3, max: 120 }),
    body('message').isString().trim().isLength({ min: 10, max: 3000 }),
  ],
  validate,
  catchAsync(async (req, res) => {
    const message = await ContactMessage.create(req.body);

    // Deliver every enquiry to the admin team: in-app notifications plus email
    // when SMTP is configured. A delivery issue must never lose the message.
    try {
      const admins = await User.find({ role: 'admin', isActive: true }).select('email');
      if (admins.length) {
        await Notification.insertMany(
          admins.map((admin) => ({
            userId: admin._id,
            title: 'New contact message',
            message: `${message.name} (${message.email}): ${message.subject} — ${message.message.slice(0, 160)}`,
            type: 'request',
            link: `/admin?tab=messages`,
          })),
        );
      }

      const adminEmails = admins.map((admin) => admin.email);
      if (process.env.ADMIN_EMAIL) adminEmails.push(process.env.ADMIN_EMAIL);
      const recipients = [...new Set(adminEmails)];
      if (recipients.length) {
        await sendEmail({
          to: recipients.join(', '),
          subject: `BloodBridge contact: ${message.subject}`,
          text: [
            `From: ${message.name} <${message.email}>`,
            `Subject: ${message.subject}`,
            '',
            message.message,
          ].join('\n'),
        });
      }
    } catch (error) {
      console.error('[contact] Could not notify administrators:', error.message);
    }

    res.status(201).json({ success: true, message: 'Your message has been received.' });
  }),
);

export default router;
