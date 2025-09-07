import React, { useEffect, useRef, useState } from "react";

/**
 * Full-featured Printing Tracker
 * - Dark mode
 * - Mobile-first responsive
 * - Summary dashboard + extended stats
 * - Order status workflow
 * - Due-soon highlight
 * - Saved names + favorites (frequent customers)
 * - Edit, Delete, Toggle Paid
 * - Export CSV / Print (single + all)
 * - LocalStorage persistence
 */

const STATUS_ORDER = ["Not Started", "In Progress", "Ready", "Delivered"];

function formatCurrency(n) {
  const num = Number(n || 0);
  return `₱${num.toLocaleString("en-PH", { maximumFractionDigits: 2 })}`;
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function daysUntil(dateISO) {
  if (!dateISO) return Infinity;
  const now = new Date();
  const target = new Date(dateISO + "T00:00:00");
  const diff = Math.floor(
    (target - new Date(now.toDateString())) / (1000 * 60 * 60 * 24)
  );
  return diff; // 0 = today, 1 = tomorrow, negative = past
}

export default function App() {
  // Dark mode
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem("darkMode") === "true"
  );

  useEffect(() => {
    localStorage.setItem("darkMode", darkMode ? "true" : "false");
    if (darkMode) document.documentElement.classList.add("dark");
    else document.documentElement.classList.remove("dark");
  }, [darkMode]);

  // Orders, saved names and favorites
  const [orders, setOrders] = useState(() => {
    const raw = localStorage.getItem("orders");
    return raw ? JSON.parse(raw) : [];
  });
  const [savedNames, setSavedNames] = useState(() => {
    const raw = localStorage.getItem("savedNames");
    return raw ? JSON.parse(raw) : [];
  });
  const [favorites, setFavorites] = useState(() => {
    const raw = localStorage.getItem("favorites");
    return raw ? JSON.parse(raw) : [];
  });

  // Form and UI
  const [form, setForm] = useState({
    name: "",
    fileName: "",
    type: "Text Only",
    color: "Black and White",
    size: "Short / A4",
    pages: 1,
    dateInquired: "",
    dateMeet: "",
    customPrice: "",
    paid: false,
    status: "Not Started",
  });
  const [editingIndex, setEditingIndex] = useState(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All"); // All, Paid, Unpaid, Status...
  const [showSummary, setShowSummary] = useState(false);

  // Refs
  const formRef = useRef(null);

  // persist to localStorage
  useEffect(() => {
    localStorage.setItem("orders", JSON.stringify(orders));
  }, [orders]);
  useEffect(() => {
    localStorage.setItem("savedNames", JSON.stringify(savedNames));
  }, [savedNames]);
  useEffect(() => {
    localStorage.setItem("favorites", JSON.stringify(favorites));
  }, [favorites]);

  // Price table
  const prices = {
    "Text Only": {
      "Black and White": { "Short / A4": 3, Long: 4 },
      "Partially Colored": { "Short / A4": 4, Long: 5 },
      "Full Colored": { "Short / A4": 5, Long: 6 },
    },
    "Text with Image": {
      "Black and White": { "Short / A4": 4, Long: 6 },
      "Partially Colored": { "Short / A4": 6, Long: 8 },
      "Full Colored": { "Short / A4": 8, Long: 10 },
    },
    "Pictures Only": {
      "Black and White": { "Short / A4": 5, Long: 7 },
      "Partially Colored": { "Short / A4": 8, Long: 10 },
      "Full Colored": { "Short / A4": 11, Long: 13 },
    },
  };

  const pricePerPage = (f) => {
    try {
      return prices[f.type][f.color][f.size];
    } catch {
      return 0;
    }
  };

  const calculateTotal = (f) => {
    const ppp = pricePerPage(f);
    const pages = Number(f.pages || 0);
    const base = ppp * pages;
    const custom = Number(f.customPrice || 0);
    return custom || base;
  };

  // Form submit - add or update
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      alert("Customer name is required.");
      return;
    }
    if (!form.fileName.trim()) {
      alert("File Name / Title is required.");
      return;
    }

    const order = {
      ...form,
      pages: Number(form.pages) || 1,
      total: calculateTotal(form),
      createdAt: new Date().toISOString(),
    };

    if (editingIndex !== null) {
      const updated = [...orders];
      updated[editingIndex] = order;
      setOrders(updated);
      setEditingIndex(null);
    } else {
      setOrders([...orders, order]);
      if (form.name && !savedNames.includes(form.name)) {
        setSavedNames([...savedNames, form.name]);
      }
    }

    setForm({
      name: "",
      fileName: "",
      type: "Text Only",
      color: "Black and White",
      size: "Short / A4",
      pages: 1,
      dateInquired: "",
      dateMeet: "",
      customPrice: "",
      paid: false,
      status: "Not Started",
    });
  };

  // actions
  const togglePaid = (index) => {
    const updated = [...orders];
    updated[index].paid = !updated[index].paid;
    setOrders(updated);
  };

  const deleteOrder = (index) => {
  if (!window.confirm("Delete this order?")) return;
  setOrders(orders.filter((_, i) => i !== index));
  };

  const editOrder = (index) => {
    setForm(orders[index]);
    setEditingIndex(index);
    setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  };

  const advanceStatus = (index) => {
    const updated = [...orders];
    const cur = updated[index].status || "Not Started";
    const idx = STATUS_ORDER.indexOf(cur);
    const next =
      idx >= 0 && idx < STATUS_ORDER.length - 1
        ? STATUS_ORDER[idx + 1]
        : STATUS_ORDER[idx];
    updated[index].status = next;
    setOrders(updated);
  };

  const setStatus = (index, status) => {
    const updated = [...orders];
    updated[index].status = status;
    setOrders(updated);
  };

  const toggleFavorite = (name) => {
    if (favorites.includes(name))
      setFavorites(favorites.filter((n) => n !== name));
    else setFavorites([...favorites, name]);
  };

  const filteredOrders = orders.filter((o) => {
    const matchesSearch = o.name.toLowerCase().includes(search.toLowerCase());
    let matchesFilter = true;
    if (filter === "Paid") matchesFilter = o.paid;
    else if (filter === "Unpaid") matchesFilter = !o.paid;
    else if (STATUS_ORDER.includes(filter)) matchesFilter = o.status === filter;
    return matchesSearch && matchesFilter;
  });

  const totalIncome = orders.reduce(
    (s, o) => s + Number(o.paid ? o.total : 0),
    0
  );
  const unpaidBalance = orders.reduce(
    (s, o) => s + Number(!o.paid ? o.total : 0),
    0
  );
  const totalPages = orders.reduce((s, o) => s + Number(o.pages || 0), 0);
  const colorCount = orders.reduce(
    (s, o) => s + (o.color !== "Black and White" ? Number(o.pages || 0) : 0),
    0
  );
  const bwCount = totalPages - colorCount;

  const downloadCSVAll = () => {
    const headers = [
      "Customer Name",
      "File Name",
      "Type",
      "Color",
      "Size",
      "Pages",
      "Date Requested",
      "Date to Give",
      "Status",
      "Total",
      "Paid",
    ];
    const rows = orders.map((o) => [
      o.name,
      o.fileName,
      o.type,
      o.color,
      o.size,
      o.pages,
      o.dateInquired,
      o.dateMeet,
      o.status,
      o.total,
      o.paid ? "Yes" : "No",
    ]);
    const csv = [headers, ...rows]
      .map((r) =>
        r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "printing-orders.csv";
    link.click();
  };

  const downloadCSVSingle = (o) => {
    const headers = [
      "Customer Name",
      "File Name",
      "Type",
      "Color",
      "Size",
      "Pages",
      "Date Requested",
      "Date to Give",
      "Status",
      "Total",
      "Paid",
    ];
    const row = [
      o.name,
      o.fileName,
      o.type,
      o.color,
      o.size,
      o.pages,
      o.dateInquired,
      o.dateMeet,
      o.status,
      o.total,
      o.paid ? "Yes" : "No",
    ];
    const csv = [headers, row]
      .map((r) =>
        r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${o.name.replace(/\s+/g, "_")}-${o.fileName || "order"}.csv`;
    link.click();
  };

  const printOrder = (o) => {
    const html = buildPrintableHTML([o], `Order - ${o.name} - ${o.fileName}`);
    const w = window.open("", "_blank");
    if (!w) {
      alert("Popup blocked. Allow popups and try again.");
      return;
    }
    w.document.write(html);
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 400);
  };

  const printAll = () => {
    const html = buildPrintableHTML(
      orders,
      `Printing Orders Report (${new Date().toLocaleString()})`,
      {
        summary: {
          totalIncome,
          totalPages,
          unpaidBalance,
          totalOrders: orders.length,
        },
      }
    );
    const w = window.open("", "_blank");
    if (!w) {
      alert("Popup blocked. Allow popups and try again.");
      return;
    }
    w.document.write(html);
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 400);
  };

  function buildPrintableHTML(list, title = "Report", opts = {}) {
    const headerStyle =
      "font-family: Arial, Helvetica, sans-serif; margin-bottom: 12px;";
    const rowStyle =
      "font-family: Arial, Helvetica, sans-serif; border-bottom: 1px solid #ddd; padding: 8px 0;";
    const summaryHTML = opts.summary
      ? `
      <div style="margin-bottom:12px;">
        <strong>Total Orders:</strong> ${opts.summary.totalOrders} &nbsp; 
        <strong>Total Income (Paid):</strong> ${formatCurrency(
          opts.summary.totalIncome
        )} &nbsp; 
        <strong>Total Pages:</strong> ${opts.summary.totalPages} &nbsp;
        <strong>Unpaid:</strong> ${formatCurrency(opts.summary.unpaidBalance)}
      </div>`
      : "";
    const rows = list
      .map(
        (o) => `
      <div style="${rowStyle}">
        <div><strong>${o.name}</strong> — ${o.fileName}</div>
        <div>${o.type} • ${o.color} • ${o.size} • ${o.pages} pages</div>
        <div>Total: ${formatCurrency(o.total)} • Status: ${o.status} • Paid: ${
          o.paid ? "Yes" : "No"
        }</div>
        <div>Requested: ${o.dateInquired || "N/A"} • To Give: ${
          o.dateMeet || "N/A"
        }</div>
      </div>
    `
      )
      .join("");
    return `
      <html>
        <head>
          <title>${title}</title>
          <meta name="viewport" content="width=device-width,initial-scale=1"/>
        </head>
        <body>
          <div style="padding:16px;">
            <h2 style="${headerStyle}">${title}</h2>
            ${summaryHTML}
            ${rows}
          </div>
        </body>
      </html>
    `;
  }

  const inputClass =
    "border p-2 w-full rounded outline-none " +
    (darkMode
      ? "bg-gray-800 text-white border-gray-700"
      : "bg-white text-black border-gray-300");

  const dueBadge = (dateISO) => {
    const d = daysUntil(dateISO);
    if (d === 0)
      return (
        <span className="text-xs font-semibold text-white bg-red-600 px-2 py-0.5 rounded">
          Due Today
        </span>
      );
    if (d === 1)
      return (
        <span className="text-xs font-semibold text-black bg-yellow-300 px-2 py-0.5 rounded">
          Due Tomorrow
        </span>
      );
    return null;
  };

  const textClass = (light, dark) => (darkMode ? dark : light);

  return (
    <div
      className={`min-h-screen p-4 max-w-xl mx-auto ${
        darkMode ? "bg-gray-900 text-white" : "bg-gray-50 text-black"
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-bold">📑 Printing Tracker</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              downloadCSVAll();
            }}
            className="px-3 py-1 bg-green-600 text-white rounded text-sm"
            title="Download all as CSV"
          >
            ⬇️ CSV
          </button>
          <button
            onClick={() => printAll()}
            className="px-3 py-1 bg-indigo-600 text-white rounded text-sm"
            title="Print all orders"
          >
            🖨️ Print
          </button>
          <button
            onClick={() => setDarkMode(!darkMode)}
            className="px-3 py-1 rounded bg-gray-700 text-white text-sm"
            title="Toggle dark"
          >
            {darkMode ? "☀️" : "🌙"}
          </button>
        </div>
      </div>

      {/* Summary toggle */}
      <div className="mb-4">
        <button
          onClick={() => setShowSummary(!showSummary)}
          className="w-full bg-purple-600 text-white py-2 rounded"
        >
          {showSummary ? "Hide Summary" : "📊 Show Summary"}
        </button>
        {showSummary && (
          <div
            className={`mt-3 p-3 rounded ${
              darkMode ? "bg-gray-800" : "bg-white"
            } shadow`}
          >
            <div className="flex justify-between">
              <div>
                <div className="text-sm text-gray-500">Total Orders</div>
                <div className="font-semibold">{orders.length}</div>
              </div>
              <div>
                <div className="text-sm text-gray-500">Total Income (Paid)</div>
                <div className="font-semibold">{formatCurrency(totalIncome)}</div>
              </div>
            </div>
            <div className="mt-2 flex justify-between">
              <div>
                <div className="text-sm text-gray-500">Unpaid Balance</div>
                <div className="font-semibold">{formatCurrency(unpaidBalance)}</div>
              </div>
              <div>
                <div className="text-sm text-gray-500">Pages (Total / Color / B&W)</div>
                <div className="font-semibold">{totalPages} / {colorCount} / {bwCount}</div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Form */}
      <form
        ref={formRef}
        onSubmit={handleSubmit}
        className={`mb-6 space-y-3`}
      >
        <label className="block font-medium">👤 Customer Name</label>
        <div className="flex gap-2">
          <input
            list="nameOptions"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className={inputClass}
            placeholder="Type or pick saved name"
            required
          />
          <button
            type="button"
            onClick={() => toggleFavorite(form.name)}
            className="px-3 py-1 rounded bg-yellow-400 text-black"
            title="Toggle favorite for this name"
          >
            ⭐
          </button>
        </div>
        <datalist id="nameOptions">
          {savedNames.map((n, idx) => (
            <option key={idx} value={n} />
          ))}
        </datalist>

        <label className="block font-medium">📂 File Name / Title</label>
        <input
          value={form.fileName}
          onChange={(e) => setForm({ ...form, fileName: e.target.value })}
          className={inputClass}
          placeholder="e.g. ResearchPaper.pdf"
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div>
            <label className="block font-medium">📝 Contents</label>
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
              className={inputClass}
            >
              <option>Text Only</option>
              <option>Text with Image</option>
              <option>Pictures Only</option>
            </select>
          </div>

          <div>
            <label className="block font-medium">🎨 Color Type</label>
            <select
              value={form.color}
              onChange={(e) => setForm({ ...form, color: e.target.value })}
              className={inputClass}
            >
              <option>Black and White</option>
              <option>Partially Colored</option>
              <option>Full Colored</option>
            </select>
          </div>

          <div>
            <label className="block font-medium">📄 Paper Size</label>
            <select
              value={form.size}
              onChange={(e) => setForm({ ...form, size: e.target.value })}
              className={inputClass}
            >
              <option>Short / A4</option>
              <option>Long</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div>
            <label className="block font-medium">📚 Pages</label>
            <input
              type="number"
              min="1"
              value={form.pages}
              onChange={(e) =>
                setForm({ ...form, pages: parseInt(e.target.value) || 1 })
              }
              className={inputClass}
            />
          </div>

          <div>
            <label className="block font-medium">💰 Custom Price (optional)</label>
            <input
              type="number"
              value={form.customPrice}
              onChange={(e) =>
                setForm({
                  ...form,
                  customPrice: e.target.value ? Number(e.target.value) : "",
                })
              }
              className={inputClass}
            />
          </div>

          <div>
            <label className="block font-medium">📌 Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className={inputClass}
            >
              {STATUS_ORDER.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label className="block font-medium">📅 Date Requested</label>
            <input
              type="date"
              value={form.dateInquired}
              onChange={(e) =>
                setForm({ ...form, dateInquired: e.target.value })
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className="block font-medium">📦 Date to Give</label>
            <input
              type="date"
              value={form.dateMeet}
              onChange={(e) =>
                setForm({ ...form, dateMeet: e.target.value })
              }
              className={inputClass}
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.paid}
              onChange={(e) =>
                setForm({ ...form, paid: e.target.checked })
              }
            />
            <span className="font-medium">Paid</span>
          </label>

          <div className="ml-auto text-sm">
            Price preview: <strong>{formatCurrency(calculateTotal(form))}</strong>
          </div>
        </div>

        <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded">
          {editingIndex !== null
            ? "💾 Save Changes"
            : `Add Order (${formatCurrency(calculateTotal(form))})`}
        </button>
      </form>

      {/* Quick favorites */}
      <div className="mb-4">
        <div className="text-sm text-gray-500 mb-1">⭐ Frequent customers</div>
        <div className="flex gap-2 flex-wrap">
          {favorites.length === 0 && (
            <div className="text-xs text-gray-500">
              No favorites yet — toggle the ⭐ next to name to add.
            </div>
          )}
          {favorites.map((f, i) => (
            <button
              key={i}
              className="px-3 py-1 bg-yellow-400 rounded text-sm"
              onClick={() => setForm({ ...form, name: f })}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Search and filters */}
      <div className="mb-4 flex flex-col sm:flex-row gap-2">
        <input
          placeholder="🔍 Search by name"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={inputClass}
        />
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className={inputClass}
        >
          <option>All</option>
          <option>Paid</option>
          <option>Unpaid</option>
          {STATUS_ORDER.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>

      {/* Orders list */}
      <div>
        <h2 className="text-lg font-semibold mb-2">📋 Orders</h2>
        <ul className="space-y-3">
          {filteredOrders.length === 0 && (
            <div className={darkMode ? "text-gray-400" : "text-gray-500 text-sm"}>
              No orders found.
            </div>
          )}
          {filteredOrders.map((o, i) => {
            const dueTag = dueBadge(o.dateMeet);
            const isFavorite = favorites.includes(o.name);
            return (
              <li
                key={i}
                className={`p-3 rounded shadow ${
                  o.paid
                    ? darkMode
                      ? "bg-green-900"
                      : "bg-green-100"
                    : darkMode
                    ? "bg-red-900"
                    : "bg-red-100"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <strong
                        className={textClass("text-black text-sm", "text-gray-300")}
                      >
                        {o.name}
                      </strong>
                      {isFavorite && (
                        <span className="text-xs px-2 py-0.5 bg-yellow-300 rounded">
                          Fav
                        </span>
                      )}
                      {dueTag && <span>{dueTag}</span>}
                    </div>
                    <div
                      className={textClass("text-black text-sm", "text-gray-300")}
                    >
                      {o.fileName}
                    </div>
                    <div
                      className={textClass("text-gray-800 text-xs mt-1", "text-gray-400 text-xs mt-1")}
                    >
                      {o.type} • {o.color} • {o.size} • {o.pages} pages
                    </div>
                    <div className={textClass("text-black mt-1 text-sm", "text-gray-300 mt-1")}>
                      Total: <strong>{formatCurrency(o.total)}</strong>
                    </div>
                    <div
                      className={textClass(
                        "text-gray-700 mt-1 text-xs",
                        "text-gray-400 mt-1 text-xs"
                      )}
                    >
                      Requested: {o.dateInquired || "N/A"} • To Give: {o.dateMeet || "N/A"}
                    </div>
                    <div
                      className={textClass("text-gray-800 mt-1 text-xs", "text-gray-300 mt-1 text-xs")}
                    >
                      Status: <span className="font-semibold">{o.status}</span> • Paid:{" "}
                      <span className="font-semibold">{o.paid ? "Yes" : "No"}</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <button className="px-3 py-1 bg-gray-800 text-white rounded text-sm" onClick={()=>togglePaid(i)}>
                      Mark {o.paid ? "Unpaid" : "Paid"}
                    </button>
                    <button className="px-3 py-1 bg-indigo-600 text-white rounded text-sm" onClick={()=>advanceStatus(i)}>
                      Advance
                    </button>
                    <button className="px-3 py-1 bg-gray-400 rounded text-sm" onClick={()=>editOrder(i)}>
                      Edit
                    </button>
                    <button className="px-3 py-1 bg-red-600 text-white rounded text-sm" onClick={()=>deleteOrder(i)}>
                      Delete
                    </button>
                    <button className="px-3 py-1 bg-green-600 text-white rounded text-sm" onClick={()=>printOrder(o)}>
                      Print
                    </button>
                    <button className="px-3 py-1 bg-yellow-500 text-black rounded text-sm" onClick={()=>downloadCSVSingle(o)}>
                      CSV
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
