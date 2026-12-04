import Contact from "../models/Contact.js";
import Inquiry from "../models/Inquiry.js";
import crudFactory from "./crudFactory.js";

/* Public contact channels (email, GitHub, ...) - admin CRUD, everyone can read */
export const contactController = crudFactory(Contact, {
  name: "Contact",
  fields: ["label", "type", "value", "url", "isPrimary", "displayOrder"],
  sort: { displayOrder: 1, createdAt: 1 },
  prepare(data) {
    const out = { ...data };
    if (out.isPrimary !== undefined) out.isPrimary = out.isPrimary === true || out.isPrimary === "true";
    if (out.displayOrder !== undefined && out.displayOrder !== "") out.displayOrder = Number(out.displayOrder);
    return out;
  },
});

/* Private contact-form messages - anyone can create, only the admin can read/update/delete */
const inquiryCrud = crudFactory(Inquiry, {
  name: "Inquiry",
  fields: ["firstName", "lastName", "emailAddress", "contactNumber", "message", "status"],
  sort: { createdAt: -1 },
});

export const inquiryController = {
  ...inquiryCrud,

  /**
   * POST /api/inquiries (public contact form)
   * Visitors cannot choose the status; every new message starts as "new".
   */
  async submit(req, res) {
    const { firstName, lastName, emailAddress, contactNumber, message } = req.body || {};
    const inquiry = await Inquiry.create({ firstName, lastName, emailAddress, contactNumber, message, status: "new" });
    res.status(201).json({
      success: true,
      message: "Thanks! Your message was sent.",
      // Only echo back what the visitor sent, plus the id and date
      data: {
        _id: inquiry._id,
        firstName: inquiry.firstName,
        lastName: inquiry.lastName,
        emailAddress: inquiry.emailAddress,
        createdAt: inquiry.createdAt,
      },
    });
  },
};
