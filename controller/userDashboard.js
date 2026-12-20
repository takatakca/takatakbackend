"use strict";
const User = require("../models/User");
const { getOrders, getInvoices, getTickets } = require("../services/upmindService");

// Keep independently confirmed sections when another Upmind endpoint is down.
// A missing or incomplete list must never produce a numerical zero.
async function loadSection(load, clientId) {
  if (!clientId) return { status: "not_linked", rows: [] };
  try {
    const rows = await load(clientId);
    if (Array.isArray(rows)) return { status: "available", rows };
  } catch {
    // Provider details (including URLs or credentials) do not belong in the response.
  }
  return { status: "unavailable", rows: [] };
}

async function getUserDashboard(req, res) {
  res.set("Cache-Control", "private, no-store");
  try {
    const user = await User.findById(req.user.id).select("+upmindClientId");
    if (!user) return res.status(404).json({ error: "User not found" });

    const [orders, invoices, tickets] = await Promise.all(
      [getOrders, getInvoices, getTickets].map(load => loadSection(load, user.upmindClientId))
    );
    const sections = { orders: orders.status, invoices: invoices.status, tickets: tickets.status };
    const available = Object.values(sections).filter(status => status === "available").length;
    const integrationStatus = available === 3 ? "available" : available ? "partial" : orders.status;
    const count = (section, status) => {
      if (section.status !== "available") return null;
      return status ? section.rows.filter(row => row.status === status).length : section.rows.length;
    };

    return res.json({
      user: {
        id: user._id,
        email: user.email,
        name: [user.firstName, user.lastName].filter(Boolean).join(" ").trim(),
        upmindClientId: user.upmindClientId || null,
      },
      summary: {
        totalOrders: count(orders),
        totalInvoices: count(invoices),
        unpaidInvoices: count(invoices, "unpaid"),
        activeTickets: count(tickets, "open"),
      },
      activeProducts: orders.rows.filter(o => o.status === "active").map(o => o.domain || o.product).filter(Boolean),
      invoices: invoices.rows,
      tickets: tickets.rows,
      integrationsAvailable: integrationStatus === "available",
      integrationStatus,
      sections,
      activity: [
        { action: "login", at: user.lastActionAt || null },
        { action: "registered", at: user.createdAt || null },
      ],
    });
  } catch {
    console.error("Dashboard unavailable");
    return res.status(500).json({ error: "Could not load dashboard" });
  }
}

module.exports = { getUserDashboard };
