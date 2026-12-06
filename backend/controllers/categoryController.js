const Category = require('../models/Category');
const Book = require('../models/Book');
const { logActivity } = require('../services/activityService');

exports.getCategories = async (req, res, next) => {
  try {
    const categories = await Category.find().sort({ name: 1 }).lean();
    const bookCounts = await Book.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 }, totalCopies: { $sum: '$totalQuantity' } } },
    ]);
    const countMap = new Map(
      bookCounts.map((c) => [String(c._id), { bookCount: c.count, totalCopies: c.totalCopies }])
    );

    const enriched = categories.map((cat) => ({
      ...cat,
      bookCount: countMap.get(String(cat._id))?.bookCount || 0,
      totalCopies: countMap.get(String(cat._id))?.totalCopies || 0,
    }));

    res.json({
      success: true,
      data: enriched,
    });
  } catch (error) {
    next(error);
  }
};

exports.createCategory = async (req, res, next) => {
  try {
    const { name, description, color } = req.body;
    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Category name is required.',
      });
    }

    const existing = await Category.findOne({
      name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'A category with this name already exists.',
      });
    }

    const category = await Category.create({ name, description, color });

    await logActivity({
      userId: req.user._id,
      action: 'CATEGORY_CREATED',
      entityType: 'Category',
      entityId: category._id,
      description: `Created category "${category.name}"`,
      req,
    });

    res.status(201).json({
      success: true,
      message: 'Category created successfully.',
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

exports.updateCategory = async (req, res, next) => {
  try {
    const { name, description, color } = req.body;
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }

    if (name !== undefined) category.name = name;
    if (description !== undefined) category.description = description;
    if (color !== undefined) category.color = color;

    await category.save();

    await logActivity({
      userId: req.user._id,
      action: 'CATEGORY_UPDATED',
      entityType: 'Category',
      entityId: category._id,
      description: `Updated category "${category.name}"`,
      req,
    });

    res.json({
      success: true,
      message: 'Category updated successfully.',
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

exports.deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }

    const linkedBooks = await Book.countDocuments({ category: category._id });
    if (linkedBooks > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete "${category.name}" because ${linkedBooks} book(s) belong to this category.`,
      });
    }

    await Category.findByIdAndDelete(category._id);

    await logActivity({
      userId: req.user._id,
      action: 'CATEGORY_DELETED',
      entityType: 'Category',
      entityId: category._id,
      description: `Deleted category "${category.name}"`,
      req,
    });

    res.json({
      success: true,
      message: 'Category deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};
