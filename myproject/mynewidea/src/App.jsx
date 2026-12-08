import React, { useState, useEffect, useMemo, useCallback } from "react";
import "./App.css";

// Default wholesale catalog based on user's exact price list
const DEFAULT_PRODUCTS = [
  {
    id: 1,
    name: "FCM MILK 500 ML",
    category: "milk",
    volume: "500 ML",
    price: 41.0,
    tag: "Family Pack",
    crateSize: 20
  },
  {
    id: 2,
    name: "FCM MILK 110 ML",
    category: "milk",
    volume: "110 ML",
    price: 9.0,
    tag: "Tea Special",
    crateSize: 50
  },
  {
    id: 3,
    name: "CURD 100 ML",
    category: "curd",
    volume: "100 ML",
    price: 8.5,
    tag: "Cup / Pouch",
    crateSize: 20
  },
  {
    id: 4,
    name: "FCM MILK 250 ML",
    category: "milk",
    volume: "250 ML",
    price: 20.5,
    tag: "Half Bottle",
    crateSize: 20
  },
  {
    id: 5,
    name: "CURD 500 ML",
    category: "curd",
    volume: "500 ML",
    price: 41.0,
    tag: "Family Dahi",
    crateSize: 10
  },
  {
    id: 6,
    name: "CURD 400 ML",
    category: "curd",
    volume: "400 ML",
    price: 34.0,
    tag: "Medium Pack",
    crateSize: 10
  },
  {
    id: 7,
    name: "BUTTER MILK",
    category: "buttermilk",
    volume: "200 ML",
    price: 8.5,
    tag: "Chilled Chaas",
    crateSize: 30
  }
];

function App() {
  // Load stored prices or use defaults
  const [prices, setPrices] = useState(() => {
    try {
      const saved = localStorage.getItem("dairy_prices");
      if (saved) return JSON.parse(saved);
    } catch {
      // fallback
    }
    const initial = {};
    DEFAULT_PRODUCTS.forEach((p) => {
      initial[p.id] = p.price;
    });
    return initial;
  });

  // Load stored quantities
  const [quantities, setQuantities] = useState(() => {
    try {
      const saved = localStorage.getItem("dairy_quantities");
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Customer / Shop name
  const [customerName, setCustomerName] = useState(() => {
    try {
      return localStorage.getItem("dairy_customer") || "";
    } catch {
      return "";
    }
  });

  // Past bills history
  const [billHistory, setBillHistory] = useState(() => {
    try {
      const saved = localStorage.getItem("dairy_bill_history");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // UI state
  const [activeCategory, setActiveCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isBillModalOpen, setIsBillModalOpen] = useState(false);
  const [isPriceModalOpen, setIsPriceModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [modalDate, setModalDate] = useState("");

  // Persist state
  useEffect(() => {
    localStorage.setItem("dairy_quantities", JSON.stringify(quantities));
  }, [quantities]);

  useEffect(() => {
    localStorage.setItem("dairy_prices", JSON.stringify(prices));
  }, [prices]);

  useEffect(() => {
    localStorage.setItem("dairy_customer", customerName);
  }, [customerName]);

  useEffect(() => {
    localStorage.setItem("dairy_bill_history", JSON.stringify(billHistory));
  }, [billHistory]);

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 2200);
  }, []);

  // Stepper handlers
  const handleQuantityChange = (id, rawValue) => {
    if (rawValue === "") {
      const copy = { ...quantities };
      delete copy[id];
      setQuantities(copy);
      return;
    }
    const val = parseInt(rawValue, 10);
    if (isNaN(val) || val <= 0) {
      const copy = { ...quantities };
      delete copy[id];
      setQuantities(copy);
    } else {
      setQuantities((prev) => ({ ...prev, [id]: val }));
    }
  };

  const handleStep = (id, delta) => {
    const current = Number(quantities[id]) || 0;
    const next = Math.max(0, current + delta);
    if (next === 0) {
      const copy = { ...quantities };
      delete copy[id];
      setQuantities(copy);
    } else {
      setQuantities((prev) => ({ ...prev, [id]: next }));
    }
  };

  const handleQuickAdd = (id, amount) => {
    const current = Number(quantities[id]) || 0;
    const next = current + amount;
    setQuantities((prev) => ({ ...prev, [id]: next }));
    showToast(`+${amount} added`);
  };

  // Reset bill
  const handleResetBill = () => {
    if (Object.keys(quantities).length === 0 && !customerName) {
      showToast("Bill is already empty");
      return;
    }
    if (window.confirm("Clear all items and start a new bill?")) {
      setQuantities({});
      setCustomerName("");
      setIsBillModalOpen(false);
      showToast("Bill cleared");
    }
  };

  // Update a single price
  const handlePriceChange = (id, val) => {
    const numeric = parseFloat(val);
    setPrices((prev) => ({
      ...prev,
      [id]: isNaN(numeric) ? 0 : numeric
    }));
  };

  // Reset prices to catalog defaults
  const handleResetPricesToDefault = () => {
    if (window.confirm("Reset all prices back to standard defaults?")) {
      const initial = {};
      DEFAULT_PRODUCTS.forEach((p) => {
        initial[p.id] = p.price;
      });
      setPrices(initial);
      showToast("Prices reset to standard rates");
    }
  };

  // Open invoice modal with captured timestamp
  const handleOpenBillModal = () => {
    setModalDate(
      new Date().toLocaleDateString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric"
      })
    );
    setIsBillModalOpen(true);
  };

  // Price helper
  const getProductPrice = (product) => {
    return prices[product.id] !== undefined ? prices[product.id] : product.price;
  };

  // Calculated totals
  const totalQuantity = useMemo(() => {
    return DEFAULT_PRODUCTS.reduce((sum, p) => {
      return sum + (Number(quantities[p.id]) || 0);
    }, 0);
  }, [quantities]);

  const grandTotal = useMemo(() => {
    return DEFAULT_PRODUCTS.reduce((sum, p) => {
      const qty = Math.max(0, Number(quantities[p.id]) || 0);
      const rate = prices[p.id] !== undefined ? prices[p.id] : p.price;
      return sum + qty * rate;
    }, 0);
  }, [quantities, prices]);

  // Selected items list
  const activeItems = useMemo(() => {
    return DEFAULT_PRODUCTS.filter((p) => (Number(quantities[p.id]) || 0) > 0).map(
      (p) => {
        const qty = Number(quantities[p.id]);
        const unitPrice = prices[p.id] !== undefined ? prices[p.id] : p.price;
        return {
          ...p,
          qty,
          unitPrice,
          total: qty * unitPrice
        };
      }
    );
  }, [quantities, prices]);

  // Save current bill to history
  const handleSaveBill = () => {
    if (totalQuantity === 0) {
      showToast("Add items to bill first");
      return;
    }

    const billRecord = {
      id: Date.now(),
      date: new Date().toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short"
      }),
      customer: customerName.trim() || "Counter Cash Sale",
      totalQty: totalQuantity,
      grandTotal: grandTotal,
      items: activeItems
    };

    setBillHistory((prev) => [billRecord, ...prev.slice(0, 24)]);
    setQuantities({});
    setCustomerName("");
    setIsBillModalOpen(false);
    showToast("Bill saved successfully!");
  };

  // WhatsApp bill share
  const handleShareWhatsApp = () => {
    if (totalQuantity === 0) {
      showToast("Add items to bill first");
      return;
    }

    const dateStr = new Date().toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short"
    });
    const custStr = customerName.trim() ? `👤 *Customer:* ${customerName}\n` : "";

    let message = `🥛 *SHREE DAIRY WHOLESALE BILL* 🥛\n`;
    message += `📅 *Date:* ${dateStr}\n`;
    if (custStr) message += custStr;
    message += `--------------------------------\n`;

    activeItems.forEach((item, idx) => {
      message += `${idx + 1}. *${item.name}*\n   ${item.qty} pkt × ₹${item.unitPrice.toFixed(2)} = ₹${item.total.toFixed(2)}\n`;
    });

    message += `--------------------------------\n`;
    message += `📦 *Total Packets:* ${totalQuantity}\n`;
    message += `💰 *Grand Total: ₹${grandTotal.toFixed(2)}*\n`;
    message += `--------------------------------\n`;
    message += `Thank you for your order! 🙏`;

    const encoded = encodeURI(message);
    window.open(`https://wa.me/?text=${encoded}`, "_blank");
  };

  // Print bill
  const handlePrint = () => {
    window.print();
  };

  // Filter products
  const filteredProducts = useMemo(() => {
    return DEFAULT_PRODUCTS.filter((product) => {
      const matchesCategory =
        activeCategory === "all" || product.category === activeCategory;
      const matchesSearch =
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.volume.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.tag.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, searchQuery]);

  return (
    <div className="mobile-app-wrapper">
      {/* Toast Notification */}
      {toastMessage && <div className="mobile-toast">{toastMessage}</div>}

      {/* Top Application Bar */}
      <header className="mobile-app-header">
        <div className="header-brand">
          <div className="brand-logo">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M7 2h10l1 4v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V6l1-4z" />
              <path d="M10 2v4" />
              <path d="M14 2v4" />
              <circle cx="12" cy="14" r="3" fill="#16834a" />
            </svg>
          </div>
          <div>
            <h1>DAIRY MART</h1>
            <p className="sub-badge">Wholesale Counter Billing</p>
          </div>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="icon-btn"
            title="Edit Wholesale Rates"
            onClick={() => setIsPriceModalOpen(true)}
          >
            <span className="icon">₹</span>
            <span className="btn-label">Rates</span>
          </button>
          <button
            type="button"
            className="icon-btn"
            title="Saved Bills History"
            onClick={() => setIsHistoryModalOpen(true)}
          >
            <span className="icon">🕒</span>
            <span className="btn-label">History</span>
          </button>
          <button
            type="button"
            className="icon-btn reset-icon-btn"
            title="Clear Current Bill"
            onClick={handleResetBill}
          >
            <span className="icon">🗑️</span>
            <span className="btn-label">Clear</span>
          </button>
        </div>
      </header>

      {/* Main Scrollable Content */}
      <main className="mobile-main-content">
        {/* Customer / Counter Info Card */}
        <div className="customer-strip">
          <div className="customer-input-box">
            <span className="input-icon">👤</span>
            <input
              type="text"
              placeholder="Customer / Shop Name (e.g. Ramesh Tea)"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
            />
            {customerName && (
              <button
                type="button"
                className="clear-input-btn"
                onClick={() => setCustomerName("")}
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Quick Search & Filter Tabs */}
        <div className="filter-section">
          <div className="search-bar">
            <span className="search-icon">🔍</span>
            <input
              type="text"
              placeholder="Search milk, curd, 500ml..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="clear-input-btn"
                onClick={() => setSearchQuery("")}
              >
                ✕
              </button>
            )}
          </div>

          <div className="category-tabs">
            <button
              type="button"
              className={`cat-pill ${activeCategory === "all" ? "active" : ""}`}
              onClick={() => setActiveCategory("all")}
            >
              All Items ({DEFAULT_PRODUCTS.length})
            </button>
            <button
              type="button"
              className={`cat-pill ${activeCategory === "milk" ? "active" : ""}`}
              onClick={() => setActiveCategory("milk")}
            >
              🥛 Milk (3)
            </button>
            <button
              type="button"
              className={`cat-pill ${activeCategory === "curd" ? "active" : ""}`}
              onClick={() => setActiveCategory("curd")}
            >
              🥣 Curd (3)
            </button>
            <button
              type="button"
              className={`cat-pill ${activeCategory === "buttermilk" ? "active" : ""}`}
              onClick={() => setActiveCategory("buttermilk")}
            >
              🍶 Buttermilk (1)
            </button>
          </div>
        </div>

        {/* Product Cards List */}
        <div className="product-feed">
          {filteredProducts.map((product) => {
            const currentQty = Number(quantities[product.id]) || 0;
            const unitPrice = getProductPrice(product);
            const subtotal = currentQty * unitPrice;
            const isSelected = currentQty > 0;

            return (
              <div
                key={product.id}
                className={`dairy-card ${isSelected ? "card-selected" : ""}`}
              >
                <div className="card-top-row">
                  <div className="product-visual">
                    <span className="category-emoji">
                      {product.category === "milk"
                        ? "🥛"
                        : product.category === "curd"
                        ? "🥣"
                        : "🍶"}
                    </span>
                    <span className="volume-pill">{product.volume}</span>
                  </div>

                  <div className="product-details">
                    <div className="title-row">
                      <h3 className="product-title">{product.name}</h3>
                      <span className="tag-badge">{product.tag}</span>
                    </div>

                    <div className="price-row">
                      <span className="price-tag">
                        ₹{unitPrice.toFixed(2)}
                        <span className="per-unit">/pkt</span>
                      </span>
                      {isSelected && (
                        <span className="subtotal-badge">
                          Subtotal: <strong>₹{subtotal.toFixed(2)}</strong>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Touch Stepper & Wholesale Shortcuts */}
                <div className="card-action-bar">
                  <div className="touch-stepper">
                    <button
                      type="button"
                      className="step-btn minus-btn"
                      onClick={() => handleStep(product.id, -1)}
                      disabled={currentQty === 0}
                      aria-label="Decrease quantity"
                    >
                      −
                    </button>
                    <input
                      type="number"
                      pattern="[0-9]*"
                      inputMode="numeric"
                      min="0"
                      className="stepper-input"
                      placeholder="0"
                      value={quantities[product.id] ?? ""}
                      onChange={(e) =>
                        handleQuantityChange(product.id, e.target.value)
                      }
                    />
                    <button
                      type="button"
                      className="step-btn plus-btn"
                      onClick={() => handleStep(product.id, 1)}
                      aria-label="Increase quantity"
                    >
                      +
                    </button>
                  </div>

                  {/* Wholesale Quick Crate Chips */}
                  <div className="quick-add-chips">
                    <button
                      type="button"
                      className="chip-btn"
                      onClick={() => handleQuickAdd(product.id, 5)}
                    >
                      +5
                    </button>
                    <button
                      type="button"
                      className="chip-btn"
                      onClick={() => handleQuickAdd(product.id, 10)}
                    >
                      +10
                    </button>
                    <button
                      type="button"
                      className="chip-btn crate-chip"
                      onClick={() => handleQuickAdd(product.id, product.crateSize || 20)}
                    >
                      +{product.crateSize || 20} (Crate)
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* Floating Bottom Sticky Bar */}
      <footer className="mobile-bottom-bar">
        <div className="bottom-bar-summary">
          <div className="summary-qty">
            <span className="sum-label">TOTAL PACKETS</span>
            <span className="sum-val">{totalQuantity}</span>
          </div>
          <div className="summary-total">
            <span className="sum-label">GRAND TOTAL</span>
            <span className="sum-amount">₹{grandTotal.toFixed(2)}</span>
          </div>
        </div>

        <button
          type="button"
          className="checkout-btn"
          disabled={totalQuantity === 0}
          onClick={handleOpenBillModal}
        >
          <span>View Bill</span>
          <span className="arrow-icon">→</span>
        </button>
      </footer>

      {/* Bill Summary Modal / Bottom Sheet */}
      {isBillModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsBillModalOpen(false)}>
          <div
            className="bottom-sheet-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sheet-header">
              <div className="drag-handle" />
              <div className="sheet-title-row">
                <h2>Customer Invoice</h2>
                <button
                  type="button"
                  className="close-sheet-btn"
                  onClick={() => setIsBillModalOpen(false)}
                >
                  ✕
                </button>
              </div>
              <p className="invoice-meta">
                {modalDate} • {customerName ? customerName : "Cash Counter"}
              </p>
            </div>

            <div className="sheet-body print-area">
              <div className="receipt-header">
                <h3>SHREE DAIRY WHOLESALE</h3>
                <p>Daily Fresh Milk & Curd Supplier</p>
                {customerName && (
                  <p className="customer-tag">
                    Customer: <strong>{customerName}</strong>
                  </p>
                )}
                <div className="receipt-divider" />
              </div>

              <div className="receipt-table">
                <div className="receipt-thead">
                  <span>Item</span>
                  <span className="col-center">Qty</span>
                  <span className="col-right">Rate</span>
                  <span className="col-right">Total</span>
                </div>
                <div className="receipt-tbody">
                  {activeItems.map((item) => (
                    <div className="receipt-row" key={item.id}>
                      <span className="row-item-name">{item.name}</span>
                      <span className="col-center">{item.qty}</span>
                      <span className="col-right">₹{item.unitPrice.toFixed(2)}</span>
                      <span className="col-right item-total">
                        ₹{item.total.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="receipt-divider" />

              <div className="receipt-summary-box">
                <div className="sum-line">
                  <span>Total Items</span>
                  <strong>{activeItems.length} Products</strong>
                </div>
                <div className="sum-line">
                  <span>Total Quantity</span>
                  <strong>{totalQuantity} Packets</strong>
                </div>
                <div className="sum-line grand-line">
                  <span>Grand Total</span>
                  <span className="final-amount">₹{grandTotal.toFixed(2)}</span>
                </div>
              </div>

              <p className="thank-you-note">
                Thank you for your business! Have a great day!
              </p>
            </div>

            <div className="sheet-footer">
              <div className="action-buttons-grid">
                <button
                  type="button"
                  className="btn-whatsapp"
                  onClick={handleShareWhatsApp}
                >
                  <span>💬 WhatsApp</span>
                </button>
                <button
                  type="button"
                  className="btn-print"
                  onClick={handlePrint}
                >
                  <span>🖨️ Print</span>
                </button>
              </div>

              <div className="action-buttons-grid">
                <button
                  type="button"
                  className="btn-save"
                  onClick={handleSaveBill}
                >
                  <span>💾 Save & New Bill</span>
                </button>
                <button
                  type="button"
                  className="btn-reset"
                  onClick={handleResetBill}
                >
                  <span>Clear Bill</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Wholesale Rates Modal */}
      {isPriceModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsPriceModalOpen(false)}>
          <div
            className="bottom-sheet-modal rates-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sheet-header">
              <div className="drag-handle" />
              <div className="sheet-title-row">
                <h2>Edit Wholesale Rates</h2>
                <button
                  type="button"
                  className="close-sheet-btn"
                  onClick={() => setIsPriceModalOpen(false)}
                >
                  ✕
                </button>
              </div>
              <p className="invoice-meta">
                Adjust prices according to today's dairy market rates. Changes are saved automatically.
              </p>
            </div>

            <div className="sheet-body">
              <div className="rates-list">
                {DEFAULT_PRODUCTS.map((product) => (
                  <div className="rate-row" key={product.id}>
                    <div className="rate-info">
                      <strong>{product.name}</strong>
                      <span className="default-rate-label">
                        Default: ₹{product.price.toFixed(2)}
                      </span>
                    </div>
                    <div className="rate-input-wrap">
                      <span className="currency-symbol">₹</span>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        value={prices[product.id] ?? product.price}
                        onChange={(e) =>
                          handlePriceChange(product.id, e.target.value)
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="sheet-footer">
              <button
                type="button"
                className="btn-reset-rates"
                onClick={handleResetPricesToDefault}
              >
                Reset to Standard Defaults
              </button>
              <button
                type="button"
                className="btn-save"
                onClick={() => {
                  setIsPriceModalOpen(false);
                  showToast("Rates updated!");
                }}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bill History Modal */}
      {isHistoryModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsHistoryModalOpen(false)}>
          <div
            className="bottom-sheet-modal history-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sheet-header">
              <div className="drag-handle" />
              <div className="sheet-title-row">
                <h2>Saved Bills History</h2>
                <button
                  type="button"
                  className="close-sheet-btn"
                  onClick={() => setIsHistoryModalOpen(false)}
                >
                  ✕
                </button>
              </div>
              <p className="invoice-meta">
                Showing your recent wholesale counter sales.
              </p>
            </div>

            <div className="sheet-body">
              {billHistory.length === 0 ? (
                <div className="empty-history">
                  <span className="empty-icon">🧾</span>
                  <p>No saved bills yet.</p>
                  <span className="empty-sub">
                    Save a bill after checkout to see it recorded here.
                  </span>
                </div>
              ) : (
                <div className="history-list">
                  {billHistory.map((bill) => (
                    <div className="history-card" key={bill.id}>
                      <div className="history-card-header">
                        <div>
                          <strong>{bill.customer}</strong>
                          <p className="history-date">{bill.date}</p>
                        </div>
                        <span className="history-amount">
                          ₹{bill.grandTotal.toFixed(2)}
                        </span>
                      </div>
                      <div className="history-items-summary">
                        {bill.items.map((it) => (
                          <span className="history-item-pill" key={it.id}>
                            {it.name.replace("FCM ", "")}: {it.qty}
                          </span>
                        ))}
                      </div>
                      <div className="history-card-footer">
                        <span>{bill.totalQty} total packets</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {billHistory.length > 0 && (
              <div className="sheet-footer">
                <button
                  type="button"
                  className="btn-reset"
                  onClick={() => {
                    if (window.confirm("Clear all bill history?")) {
                      setBillHistory([]);
                      showToast("History cleared");
                    }
                  }}
                >
                  Clear All History
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
