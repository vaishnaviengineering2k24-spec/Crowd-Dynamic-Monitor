import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import locationsRouter from "./locations";
import zonesRouter from "./zones";
import crowdRouter from "./crowd";
import reportsRouter from "./reports";
import camerasRouter from "./cameras";
import alertsRouter from "./alerts";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(locationsRouter);
router.use(zonesRouter);
router.use(crowdRouter);
router.use(reportsRouter);
router.use(camerasRouter);
router.use(alertsRouter);

export default router;
