const Order = require('../models/Order');
const Table = require('../models/Table');
const MenuItem = require('../models/MenuItem');
const Client = require('../models/Client');
const Recipe = require('../models/Recipe');
const InventoryItem = require('../models/InventoryItem');
const InventoryLog = require('../models/InventoryLog');
const Restaurant = require('../models/Restaurant');

exports.getOrders = async (req, res) => {
  try {
    const { status, tableId, date, limit } = req.query;
    const query = {};
    if (status) query.status = status;
    if (tableId) query.tableId = tableId;
    if (date) {
      const start = new Date(date); start.setHours(0,0,0,0);
      const end = new Date(date); end.setHours(23,59,59,999);
      query.createdAt = { $gte: start, $lte: end };
    }
    let q = Order.find(query)
      .populate('tableId', 'number name')
      .populate('clientId', 'name phone')
      .sort('-createdAt');
    if (limit) q = q.limit(parseInt(limit));
    const orders = await q;
    res.json({ success: true, data: orders });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.createOrder = async (req, res) => {
  try {
    const { orderType = 'dine-in', tableId, tableNumber, items, clientId, customerName, customerPhone, bookingId, notes } = req.body;
    
    const settings = await Restaurant.findOne();
    const taxRate = settings ? settings.taxRate : 0;
    const taxPct = taxRate / 100;

    let finalClientId = clientId;
    if (!finalClientId && customerPhone) {
      let client = await Client.findOne({ phone: customerPhone });
      if (!client) {
        client = await Client.create({ name: customerName || 'Guest', phone: customerPhone });
      }
      finalClientId = client._id;
    }

    let cartTotal = 0;
    const orderItems = items.map(item => {
      cartTotal += item.price * item.quantity;
      return item;
    });
    
    const total = parseFloat(cartTotal.toFixed(2));
    const tax = parseFloat((total * taxPct).toFixed(2));
    const subtotal = parseFloat((total - tax).toFixed(2));
    
    const order = await Order.create({ 
      orderType,
      tableId: orderType === 'dine-in' ? tableId : undefined, 
      tableNumber: orderType === 'dine-in' ? tableNumber : undefined, 
      items: orderItems, 
      clientId: finalClientId, 
      bookingId, 
      notes, 
      subtotal, 
      tax, 
      total 
    });
    
    if (orderType === 'dine-in' && tableId) {
      await Table.findByIdAndUpdate(tableId, { status: 'occupied', currentOrderId: order._id });
      req.io.emit('tableStatusChanged', { tableId, status: 'occupied' });
    }
    
    await MenuItem.updateMany({ _id: { $in: items.map(i => i.menuItemId) } }, { $inc: { totalOrders: 1 } });
    
    // Auto-deduct inventory via Recipes
    for (const item of items) {
      const recipe = await Recipe.findOne({ menuItemId: item.menuItemId, isActive: true });
      if (recipe && recipe.ingredients && recipe.ingredients.length > 0) {
        for (const ing of recipe.ingredients) {
          const deductionQty = (ing.quantity / recipe.yield) * item.quantity;
          const invItem = await InventoryItem.findById(ing.inventoryItemId);
          if (invItem) {
            const previousQuantity = invItem.quantity;
            const newQuantity = Math.max(0, previousQuantity - deductionQty);
            invItem.quantity = newQuantity;
            await invItem.save();
            
            // Log the deduction
            await InventoryLog.create({
              inventoryItemId: invItem._id,
              itemName: invItem.name,
              action: 'usage',
              quantityChange: -deductionQty,
              previousQuantity,
              newQuantity,
              reason: `Used in ${item.name} (Order ${order.orderNumber})`
            });
          }
        }
      }
    }

    req.io.emit('orderCreated', order);
    res.status(201).json({ success: true, data: order });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

const validTransitions = {
  placed: ['accepted', 'cancelled'],
  accepted: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['served', 'cancelled'],
  served: ['billed'],
  billed: [],
  cancelled: [],
};

const allowedStatusByRole = {
  admin: ['placed', 'accepted', 'preparing', 'ready', 'served', 'billed', 'cancelled'],
  manager: ['placed', 'accepted', 'preparing', 'ready', 'served', 'billed', 'cancelled'],
  counter: ['placed', 'accepted', 'ready', 'served', 'billed', 'cancelled'],
  staff: ['placed', 'served', 'billed'],
  chef: ['preparing', 'ready']
};

exports.updateOrder = async (req, res) => {
  try {
    const oldOrder = await Order.findById(req.params.id);
    if (!oldOrder) return res.status(404).json({ success: false, message: 'Order not found' });
    
    // STATE MACHINE VALIDATION
    if (req.body.status && req.body.status !== oldOrder.status) {
      if (!req.user || !req.user.role) {
        return res.status(403).json({ success: false, message: 'Unauthorized: User role not found' });
      }

      const role = req.user.role;
      const currentStatus = oldOrder.status;
      const proposedStatus = req.body.status;
      
      // 1. Role Authorization validation
      const allowedForRole = allowedStatusByRole[role] || [];
      if (!allowedForRole.includes(proposedStatus)) {
         return res.status(403).json({ 
           success: false, 
           message: `Role '${role}' is not authorized to transition order to '${proposedStatus}'` 
         });
      }

      // 2. Strict Workflow validation
      const allowedNextStates = validTransitions[currentStatus] || [];
      if (!allowedNextStates.includes(proposedStatus) && currentStatus !== 'active' && currentStatus !== 'completed' && currentStatus !== 'bill-requested') {
        return res.status(400).json({ 
          success: false, 
          message: `Invalid state transition from '${currentStatus}' to '${proposedStatus}'` 
        });
      }

      // Update timestamps atomically
      // By using dot notation, Mongoose will do a granular $set 
      // without overwriting other timestamp keys
      req.body[`statusTimestamps.${proposedStatus}At`] = new Date();
      delete req.body.statusTimestamps;
    }

    const wasAlreadyCancelled = oldOrder.status === 'cancelled';
    const isNowCancelled = req.body.status === 'cancelled';
    const wasAlreadyCompleted = oldOrder.status === 'billed' || oldOrder.status === 'completed' || oldOrder.paymentStatus === 'paid';

    let isCartChanged = false;
    if (req.body.items && !isNowCancelled && !wasAlreadyCancelled) {
      const settings = await Restaurant.findOne();
      const taxRate = settings ? settings.taxRate : 0;
      const taxPct = taxRate / 100;

      let cartTotal = 0;
      req.body.items.forEach(i => cartTotal += i.price * i.quantity);
      
      const totalBeforeDiscount = parseFloat(cartTotal.toFixed(2));
      const discount = req.body.discount || oldOrder.discount || 0;
      
      req.body.total = parseFloat((totalBeforeDiscount - discount).toFixed(2));
      req.body.tax = parseFloat((req.body.total * taxPct).toFixed(2));
      req.body.subtotal = parseFloat((req.body.total - req.body.tax).toFixed(2));

      const oldItemsStr = oldOrder.items.map(i => `${i.menuItemId}:${i.quantity}`).sort().join('|');
      const newItemsStr = req.body.items.map(i => `${i.menuItemId}:${i.quantity}`).sort().join('|');
      isCartChanged = oldItemsStr !== newItemsStr;

      if (isCartChanged) {
        // Refund old items
        for (const item of oldOrder.items) {
          const recipe = await Recipe.findOne({ menuItemId: item.menuItemId, isActive: true });
          if (recipe && recipe.ingredients && recipe.ingredients.length > 0) {
            for (const ing of recipe.ingredients) {
              const refundQty = (ing.quantity / recipe.yield) * item.quantity;
              const invItem = await InventoryItem.findById(ing.inventoryItemId);
              if (invItem) {
                const previousQuantity = invItem.quantity;
                const newQuantity = previousQuantity + refundQty;
                invItem.quantity = newQuantity;
                await invItem.save();
                await InventoryLog.create({
                  inventoryItemId: invItem._id, itemName: invItem.name, action: 'restock', quantityChange: refundQty,
                  previousQuantity, newQuantity, reason: `Order ${oldOrder.orderNumber} Edited (Refunded ${item.name})`
                });
              }
            }
          }
        }
      }
    }

    // Build atomic update payload to prevent concurrency overwrites
    const atomicUpdate = { $set: {} };
    for (const key in req.body) {
        if (typeof req.body[key] !== 'undefined') {
            atomicUpdate.$set[key] = req.body[key];
        }
    }

    const order = await Order.findByIdAndUpdate(req.params.id, atomicUpdate, { new: true });
    
    if (isCartChanged) {
      // Deduct new items
      for (const item of order.items) {
        const recipe = await Recipe.findOne({ menuItemId: item.menuItemId, isActive: true });
        if (recipe && recipe.ingredients && recipe.ingredients.length > 0) {
          for (const ing of recipe.ingredients) {
            const deductionQty = (ing.quantity / recipe.yield) * item.quantity;
            const invItem = await InventoryItem.findById(ing.inventoryItemId);
            if (invItem) {
              const previousQuantity = invItem.quantity;
              const newQuantity = Math.max(0, previousQuantity - deductionQty);
              invItem.quantity = newQuantity;
              await invItem.save();
              await InventoryLog.create({
                inventoryItemId: invItem._id, itemName: invItem.name, action: 'usage', quantityChange: -deductionQty,
                previousQuantity, newQuantity, reason: `Used in ${item.name} (Order ${order.orderNumber} Edited)`
              });
            }
          }
        }
      }
    }
    
    // Auto-restock inventory if order is newly cancelled
    if (!wasAlreadyCancelled && isNowCancelled) {
      for (const item of order.items) {
        const recipe = await Recipe.findOne({ menuItemId: item.menuItemId, isActive: true });
        if (recipe && recipe.ingredients && recipe.ingredients.length > 0) {
          for (const ing of recipe.ingredients) {
            const refundQty = (ing.quantity / recipe.yield) * item.quantity;
            const invItem = await InventoryItem.findById(ing.inventoryItemId);
            if (invItem) {
              const previousQuantity = invItem.quantity;
              const newQuantity = previousQuantity + refundQty;
              invItem.quantity = newQuantity;
              await invItem.save();
              
              // Log the restock
              await InventoryLog.create({
                inventoryItemId: invItem._id,
                itemName: invItem.name,
                action: 'restock',
                quantityChange: refundQty,
                previousQuantity,
                newQuantity,
                reason: `Order ${order.orderNumber} Cancelled (Refunded ${item.name})`
              });
            }
          }
        }
      }
      
      // Free the table if it was assigned
      if (order.tableId) {
        await Table.findByIdAndUpdate(order.tableId, { status: 'free', currentOrderId: null });
        req.io.emit('tableStatusChanged', { tableId: order.tableId, status: 'free' });
      }
    }

    if (!wasAlreadyCompleted && (order.status === 'billed' || order.status === 'completed' || order.paymentStatus === 'paid')) {
      if (order.tableId) {
        await Table.findByIdAndUpdate(order.tableId, { status: 'free', currentOrderId: null });
        req.io.emit('tableStatusChanged', { tableId: order.tableId, status: 'free' });
      }
      if (order.clientId) {
        await Client.findByIdAndUpdate(order.clientId, { $inc: { totalVisits: 1, totalSpent: order.total }, lastVisit: new Date() });
      }
    }

    // Shrink WebSocket payload to orderId and newState when only status changes
    if (req.body.status && req.body.status !== oldOrder.status && !isCartChanged) {
        req.io.emit('orderStatusUpdated', {
            orderId: order._id,
            status: order.status,
            statusTimestamps: order.statusTimestamps,
            paymentStatus: order.paymentStatus
        });
    } else {
        req.io.emit('orderUpdated', order);
    }
    res.json({ success: true, data: order });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

exports.addItemsToOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    const { items } = req.body;
    
    const settings = await Restaurant.findOne();
    const taxPct = settings && settings.taxRate ? settings.taxRate / 100 : 0;

    // Determine if this is an extension on a paid order
    const isExtension = order.paymentStatus === 'paid';

    // Push new items — always mark as isPaid: false (unpaid extension)
    items.forEach(item => {
      order.items.push({ ...item, isPaid: false });
    });
    
    let cartTotal = 0;
    order.items.forEach(i => cartTotal += i.price * i.quantity);
    
    const totalBeforeDiscount = parseFloat(cartTotal.toFixed(2));
    order.total = parseFloat((totalBeforeDiscount - (order.discount || 0)).toFixed(2));
    order.tax = parseFloat((order.total * taxPct).toFixed(2));
    order.subtotal = parseFloat((order.total - order.tax).toFixed(2));

    // If this order was fully paid, transition to 'partial' so customer pays the delta
    if (isExtension) {
      order.paymentStatus = 'partial';
      // paidAmount stays as-is — it represents what was already charged
    }

    await order.save();
    
    // Auto-deduct inventory via Recipes for the newly added items
    for (const item of items) {
      const recipe = await Recipe.findOne({ menuItemId: item.menuItemId, isActive: true });
      if (recipe && recipe.ingredients && recipe.ingredients.length > 0) {
        for (const ing of recipe.ingredients) {
          const deductionQty = (ing.quantity / recipe.yield) * item.quantity;
          const invItem = await InventoryItem.findById(ing.inventoryItemId);
          if (invItem) {
            const previousQuantity = invItem.quantity;
            const newQuantity = Math.max(0, previousQuantity - deductionQty);
            invItem.quantity = newQuantity;
            await invItem.save();
            await InventoryLog.create({
              inventoryItemId: invItem._id,
              itemName: invItem.name,
              action: 'usage',
              quantityChange: -deductionQty,
              previousQuantity,
              newQuantity,
              reason: `Used in ${item.name} (Order ${order.orderNumber} ${isExtension ? 'Extension' : 'Appended'})`
            });
          }
        }
      }
    }

    req.io.emit('orderUpdated', order);
    if (isExtension) {
      req.io.emit('orderExtended', {
        orderId: order._id,
        orderNumber: order.orderNumber,
        tableNumber: order.tableNumber,
        pendingAmount: parseFloat((order.total - (order.paidAmount || 0)).toFixed(2)),
      });
    }
    res.json({ success: true, data: order });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

// Remove a single unpaid extension item from an order
exports.removeOrderItem = async (req, res) => {
  try {
    const { id, itemId } = req.params;
    const order = await Order.findById(id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

    const itemIndex = order.items.findIndex(i => i._id.toString() === itemId);
    if (itemIndex === -1) return res.status(404).json({ success: false, message: 'Item not found in order' });

    const item = order.items[itemIndex];
    // Guard: never remove an already-paid item (isPaid: true or undefined = legacy paid)
    if (item.isPaid !== false) {
      return res.status(400).json({ success: false, message: 'Cannot remove a paid item from the order' });
    }

    order.items.splice(itemIndex, 1);

    // Recalculate totals
    const settings = await Restaurant.findOne();
    const taxPct = settings && settings.taxRate ? settings.taxRate / 100 : 0;
    let cartTotal = 0;
    order.items.forEach(i => cartTotal += i.price * i.quantity);
    const totalBeforeDiscount = parseFloat(cartTotal.toFixed(2));
    order.total = parseFloat((totalBeforeDiscount - (order.discount || 0)).toFixed(2));
    order.tax = parseFloat((order.total * taxPct).toFixed(2));
    order.subtotal = parseFloat((order.total - order.tax).toFixed(2));

    // If no more unpaid items remain, revert to paid
    const pendingAmount = parseFloat((order.total - (order.paidAmount || 0)).toFixed(2));
    if (pendingAmount <= 0) {
      order.paymentStatus = 'paid';
      order.paidAmount = order.total;
    }

    await order.save();
    req.io.emit('orderUpdated', order);
    res.json({ success: true, data: order });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

exports.getOrderStats = async (req, res) => {
  try {
    const today = new Date(); today.setHours(0,0,0,0);
    const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1);
    const stats = await Order.aggregate([
      { $match: { createdAt: { $gte: today, $lt: tomorrow }, status: 'billed' } },
      { $group: { _id: null, totalRevenue: { $sum: '$total' }, totalOrders: { $sum: 1 }, avgOrderValue: { $avg: '$total' } } }
    ]);
    res.json({ success: true, data: stats[0] || { totalRevenue: 0, totalOrders: 0, avgOrderValue: 0 } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};
