import { Router } from 'express'
import * as locationController from '../controllers/location.controller.js'

const router = Router()

router.get('/states', locationController.getStates)
router.get('/districts', locationController.getDistricts)
router.get('/pincode/:pincode', locationController.lookupPincode)
router.get('/search', locationController.searchLocations)
router.get('/geocode', locationController.geocode)

export default router
