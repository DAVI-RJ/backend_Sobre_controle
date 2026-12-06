import { Op } from "sequelize";
import { parseISO } from "date-fns";
import Products from "#src/app/models/Products.js";
import { listEntities } from "#src/app/utils/listEntities.js";

import AppError from "#src/app/utils/AppErrors";
import ProductRepo from "#src/app/repository/ProductRepo.js";

const ALLOWED_SORTS = ["id", "name", "description", "price", "quantity", "createdAt", "updatedAt"];
const ATTRIBUTES = ["id", "name", "description", "price", "quantity", "createdAt", "updatedAt"];

function buildWhereProducts(company_id, query) {
  const where = { company_id: company_id };
  const { name, description, price, quantity } = query;
  const { createBefore, createAfter, updateBefore, updateAfter } = query;

  if (name) where.name = { [Op.iLike]: `%${name}%` };
  if (description) where.description = { [Op.iLike]: `%${description}%` };

  if (price) {
    const [min, max] = price.split(",").map(Number);
    if (Number.isFinite(min) && Number.isFinite(max)) {
      where.price = { [Op.between]: [min, max] };
    }
  }

  if (quantity) {
    where.quantity = { [Op.in]: quantity.split(",").map(Number) };
  }

  if (createAfter || createBefore) {
    where.createdAt = {};
    if (createAfter) where.createdAt[Op.gte] = parseISO(createAfter);
    if (createBefore) where.createdAt[Op.lte] = parseISO(createBefore);
  }
  if (updateAfter || updateBefore) {
    where.updatedAt = {};
    if (updateAfter) where.updatedAt[Op.gte] = parseISO(updateAfter);
    if (updateBefore) where.updatedAt[Op.lte] = parseISO(updateBefore);
  }

  return where;
}

export function listProducts({ company_id, query }) {
  return listEntities({
    model: Products,
    where: buildWhereProducts(company_id, query),
    query,
    allowedSorts: ALLOWED_SORTS,
    attributes: ATTRIBUTES,
  });
}

export async function createProduct({ name, description, price, quantity, companyId }) {
  const existProduct = await ProductRepo.findByNameAndCompany(name, companyId);

  if (existProduct) {
    throw new AppError("This product is already registered", 409);
  }

  return ProductRepo.create({
    name,
    description,
    price,
    quantity,
    company_id: companyId,
  });
}
