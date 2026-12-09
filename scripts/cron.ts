import "dotenv/config";
import { runJobs } from "../src/lib/jobs";
runJobs().then((out) => { console.log(out.join("\n")); process.exit(0); });
