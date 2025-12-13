const express = require('express');
const router = express.Router();
const Event = require('../Model/Event');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// -------------------- MULTER SETUP --------------------
const uploadDir = path.join(__dirname, '..', 'uploads', 'events');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname)),
});
const upload = multer({ storage });

// -------------------- CREATE EVENT --------------------
router.post('/event', upload.single('image'), async (req, res, next) => {
  try {
    const { name, code, date, location, description, category, user, maxParticipants } = req.body;

    if (!name || !code || !date || !location || !category || !user || !maxParticipants) {
      return res.status(400).json({ success: false, message: 'All required fields must be provided' });
    }

    if (!req.file) return res.status(400).json({ success: false, message: 'Event image is required' });
    if (code.length !== 8) return res.status(400).json({ success: false, message: 'Event code must be 8 characters' });

    const existingEvent = await Event.findOne({ code });
    if (existingEvent) return res.status(400).json({ success: false, message: 'Event code already exists' });

    const newEvent = new Event({
      name,
      code,
      date: new Date(date),
      location,
      description: description || '',
      category,
      user,
      maxParticipants,
      currentParticipants: 0,
      image: `uploads/events/${req.file.filename}`,
    });

    const savedEvent = await newEvent.save();
    res.status(201).json({ success: true, message: 'Event created successfully', event: savedEvent });
  } catch (error) {
    next(error);
  }
});

// -------------------- GET EVENTS BY USER --------------------
router.get('/events/user/:userid', async (req, res, next) => {
  try {
    const events = await Event.find({ user: req.params.userid })
      .select('name code date location description category image isDisabled maxParticipants currentParticipants status')
      .sort({ date: 1 });
    res.status(200).json({ success: true, message: 'Events retrieved', events });
  } catch (error) {
    next(error);
  }
});

// -------------------- UPDATE EVENT --------------------
router.put('/event/:id', upload.single('image'), async (req, res, next) => {
  try {
    const { name, date, location, description, category, maxParticipants } = req.body;
    const updateData = { name, date, location, description, category, maxParticipants };
    if (req.file) updateData.image = `uploads/events/${req.file.filename}`;

    const updatedEvent = await Event.findByIdAndUpdate(req.params.id, updateData, { new: true, runValidators: true });
    if (!updatedEvent) return res.status(404).json({ success: false, message: 'Event not found' });

    res.status(200).json({ success: true, message: 'Event updated successfully', event: updatedEvent });
  } catch (error) {
    next(error);
  }
});

// -------------------- DISABLE / ENABLE EVENT --------------------
router.patch('/event/:id/disable', async (req, res, next) => {
  try {
    const { disable } = req.body;
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found' });

    // Update isDisabled
    event.isDisabled = disable;

    // Recompute status based on isDisabled and date
    const now = new Date();
    if (event.isDisabled) {
      event.status = 'Not Available';
    } else if (event.date < now) {
      event.status = 'Completed';
    } else if (event.date.toDateString() === now.toDateString()) {
      event.status = 'Ongoing';
    } else {
      event.status = 'Upcoming';
    }

    await event.save();

    res.status(200).json({
      success: true,
      message: disable ? 'Event is currently Not Available' : 'Event enabled successfully',
      event,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;