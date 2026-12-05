// Checks the engine against the Python NLP: node scripts/parity.mjs texts.json  -> prints JSON analyses
import { engine } from "../supabase/functions/api/engine.js";
import fs from "node:fs";
const texts = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
console.log(JSON.stringify(texts.map((t) => engine.analyse(t))));
