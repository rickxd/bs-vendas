import { Router } from 'express'
import {
  createCustomerAddressController,
  deleteCustomerAddressController,
  listCustomerAddressesController,
  updateCustomerAddressController,
} from '../controllers/customer-address.controller.js'
import { requireCustomerAuth } from '../middlewares/customer-auth.js'

const customerAddressRoutes = Router()

customerAddressRoutes.use(requireCustomerAuth)
customerAddressRoutes.get('/', listCustomerAddressesController)
customerAddressRoutes.post('/', createCustomerAddressController)
customerAddressRoutes.patch('/:id', updateCustomerAddressController)
customerAddressRoutes.delete('/:id', deleteCustomerAddressController)

export default customerAddressRoutes
