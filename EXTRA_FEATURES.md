# Extra Features / Roadmap

## Planned Features

### Link to Menu (Recipe Management)
Automatically deduct inventory when a menu item is ordered.
*   **Example**: Ordering a "Margherita Pizza" automatically deducts:
    *   200g Pizza Dough
    *   100g Mozzarella Cheese
    *   50g Tomato Sauce
*   **Implementation**: Create a `Recipe` model linking `MenuItem` to multiple `InventoryItem`s with quantities. Update `orderController` to decrease stock upon order confirmation.

### Purchase Orders
*   Generate PDF purchase orders for suppliers based on low stock items.
*   Email integration to send orders directly.

### Analytics
*   Food Cost percentage calculation.
*   Wastage tracking.
