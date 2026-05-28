import express from "express";
import cors from "cors";
import "./config.js";
import { PORT } from "./config.js";
import "./db.js";
import { registerRoutes } from "./routes.js";

const app = express();
app.use(cors());
app.use(express.json());

registerRoutes(app);

app.listen(PORT, () => {
   console.log(`Server is running on http://localhost:${PORT}`);
});
