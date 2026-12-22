import 'dotenv/config.js';
import app from './app.js';
import { HandleJob } from './src/jobs/HandleJobs.js';
import { startBookingCleanup } from './src/utils/bookingCleanUp.js';


const PORT = process.env.PORT || 3000;


app.listen(PORT, () => {
    HandleJob(),
    startBookingCleanup()
}); 