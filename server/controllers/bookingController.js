const Booking = require('../models/Booking');
const Table = require('../models/Table');
const Client = require('../models/Client');

exports.getBookings = async (req, res) => {
  try {
    const { date, status, tableId } = req.query;
    const query = {};
    if (date) {
      const start = new Date(date); start.setHours(0,0,0,0);
      const end = new Date(date); end.setHours(23,59,59,999);
      query.date = { $gte: start, $lte: end };
    }
    if (status) query.status = status;
    if (tableId) query.tableId = tableId;
    const bookings = await Booking.find(query).populate('tableId', 'number name').populate('clientId', 'name phone').sort('-date');
    res.json({ success: true, data: bookings });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.createBooking = async (req, res) => {
  try {
    const { tableId, clientPhone, clientName, partySize, date, timeSlot, notes, specialRequests, occasion, source } = req.body;
    let client = await Client.findOne({ phone: clientPhone });
    if (!client) client = await Client.create({ name: clientName, phone: clientPhone });
    const booking = await Booking.create({ tableId, clientId: client._id, clientName, clientPhone, partySize, date, timeSlot, notes, specialRequests, occasion, source });
    await Table.findByIdAndUpdate(tableId, { status: 'booked' });
    req.io.emit('bookingCreated', booking);
    req.io.emit('tableStatusChanged', { tableId, status: 'booked' });
    res.status(201).json({ success: true, data: booking });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

exports.updateBooking = async (req, res) => {
  try {
    const booking = await Booking.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }).populate('tableId', 'number name');
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    if (req.body.status === 'seated') await Table.findByIdAndUpdate(booking.tableId, { status: 'occupied' });
    if (['completed', 'cancelled', 'no-show'].includes(req.body.status)) await Table.findByIdAndUpdate(booking.tableId, { status: 'free' });
    req.io.emit('bookingUpdated', booking);
    res.json({ success: true, data: booking });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

exports.deleteBooking = async (req, res) => {
  try {
    const booking = await Booking.findByIdAndDelete(req.params.id);
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    res.json({ success: true, message: 'Booking deleted' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};
