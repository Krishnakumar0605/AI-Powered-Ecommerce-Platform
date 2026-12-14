const ai = require("../services/aiService");

async function assistant(req, res, next) {
  try {
    const message = String(req.body.message || "").trim();
    if (!message || message.length > 2000) {
      return res.status(400).json({ message: "Message must contain 1–2000 characters." });
    }
    const answer = await ai.answerShoppingQuestion(message);
    return res.json({ answer });
  } catch (error) { return next(error); }
}
module.exports = { assistant };
