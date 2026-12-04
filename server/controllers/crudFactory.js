import ApiError from "../utils/ApiError.js";

/**
 * Builds list / read / create / update / remove handlers for a Mongoose model.
 *
 * @param {import("mongoose").Model} Model
 * @param {object} options
 * @param {string}   options.name          - "Project", used in messages
 * @param {string[]} options.fields        - the only body fields a client may set
 * @param {object}   [options.sort]        - default sort for list()
 * @param {Function} [options.prepare]     - (data, existingDoc?) => data, to normalise input
 * @param {Function} [options.present]     - (doc, req) => object, shapes what list/read send back
 */
export default function crudFactory(Model, { name, fields, sort = { createdAt: -1 }, prepare, present }) {
  const show = (doc, req) => (present ? present(doc, req) : doc);

  // Copies only whitelisted fields, so clients cannot set _id, timestamps, etc.
  function pick(body = {}) {
    const data = {};
    for (const field of fields) {
      if (body[field] !== undefined) data[field] = body[field];
    }
    return data;
  }

  async function findOr404(id) {
    const doc = await Model.findById(id);
    if (!doc) throw ApiError.notFound(`${name} not found`);
    return doc;
  }

  return {
    // GET /api/<resource>
    async list(req, res) {
      const docs = await Model.find().sort(sort);
      res.json({ success: true, count: docs.length, data: docs.map((d) => show(d, req)) });
    },

    // GET /api/<resource>/:id
    async read(req, res) {
      const doc = await findOr404(req.params.id);
      res.json({ success: true, data: show(doc, req) });
    },

    // POST /api/<resource>
    async create(req, res) {
      let data = pick(req.body);
      if (prepare) data = await prepare(data);
      const doc = await Model.create(data);
      res.status(201).json({ success: true, message: `${name} created`, data: doc });
    },

    // PUT /api/<resource>/:id
    async update(req, res) {
      const doc = await findOr404(req.params.id);
      let data = pick(req.body);
      if (prepare) data = await prepare(data, doc);
      doc.set(data);
      await doc.save(); // runs schema validation
      res.json({ success: true, message: `${name} updated`, data: doc });
    },

    // DELETE /api/<resource>/:id  (one record at a time - there is no bulk delete)
    async remove(req, res) {
      const doc = await findOr404(req.params.id);
      await doc.deleteOne();
      res.json({ success: true, message: `${name} deleted`, data: { _id: doc._id } });
    },
  };
}
