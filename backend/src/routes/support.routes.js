const express = require('express');
const {
  listMyTickets,
  createTicket,
  addReply,
  updateTicket,
  deleteTicket,
  adminListAll
} = require('../controllers/support.controller');
const { protect } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/role.middleware');

const router = express.Router();

router.get('/admin/list', protect, authorize('admin'), adminListAll);

router.get('/course/:courseId', protect, listMyTickets);
router.post('/course/:courseId', protect, createTicket);

router.post('/:ticketId/reply', protect, addReply);
router.patch('/:ticketId', protect, authorize('admin'), updateTicket);
router.delete('/:ticketId', protect, deleteTicket);

module.exports = router;
