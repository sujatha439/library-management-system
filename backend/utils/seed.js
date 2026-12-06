const connectDB = require('../config/db');
const User = require('../models/User');
const Category = require('../models/Category');
const Book = require('../models/Book');
const BorrowRecord = require('../models/BorrowRecord');
const Reservation = require('../models/Reservation');
const Fine = require('../models/Fine');
const Notification = require('../models/Notification');
const ActivityLog = require('../models/ActivityLog');

const seedData = async () => {
  await connectDB();

  console.log('Clearing existing database collections...');
  await Promise.all([
    User.deleteMany({}),
    Category.deleteMany({}),
    Book.deleteMany({}),
    BorrowRecord.deleteMany({}),
    Reservation.deleteMany({}),
    Fine.deleteMany({}),
    Notification.deleteMany({}),
    ActivityLog.deleteMany({}),
  ]);

  console.log('Creating users (Admin, Librarians, Students)...');
  const users = await User.create([
    {
      name: 'Dr. Arvind Mehta',
      email: 'admin@library.edu',
      password: 'Password@123',
      role: 'admin',
      memberId: 'ADM-1001',
      department: 'Central Library Administration',
      phone: '+91 98765 43210',
    },
    {
      name: 'Priya Sharma',
      email: 'librarian@library.edu',
      password: 'Password@123',
      role: 'librarian',
      memberId: 'LIB-2001',
      department: 'Circulation & Cataloging',
      phone: '+91 98765 43211',
    },
    {
      name: 'Rohan Kulkarni',
      email: 'rohan.lib@library.edu',
      password: 'Password@123',
      role: 'librarian',
      memberId: 'LIB-2002',
      department: 'Reference Desk',
      phone: '+91 98765 43212',
    },
    {
      name: 'Aarav Patel',
      email: 'student@library.edu',
      password: 'Password@123',
      role: 'student',
      memberId: 'STU-2026-001',
      department: 'Computer Science & Engineering',
      semester: '6th Semester',
      phone: '+91 98201 11223',
    },
    {
      name: 'Ananya Verma',
      email: 'ananya@library.edu',
      password: 'Password@123',
      role: 'student',
      memberId: 'STU-2026-002',
      department: 'Information Technology',
      semester: '4th Semester',
      phone: '+91 98201 44556',
    },
    {
      name: 'Karthik Nair',
      email: 'karthik@library.edu',
      password: 'Password@123',
      role: 'student',
      memberId: 'STU-2026-003',
      department: 'Electronics & Communication',
      semester: '8th Semester',
      phone: '+91 98201 77889',
    },
    {
      name: 'Sneha Iyer',
      email: 'sneha@library.edu',
      password: 'Password@123',
      role: 'student',
      memberId: 'STU-2026-004',
      department: 'Data Science & AI',
      semester: '2nd Semester',
      phone: '+91 98201 99001',
    },
  ]);

  const [admin, lib1, , stu1, stu2, stu3, stu4] = users;

  console.log('Creating categories...');
  const categories = await Category.create([
    {
      name: 'Computer Science',
      description: 'Algorithms, software engineering, databases, and systems architecture.',
      color: '#4f46e5',
    },
    {
      name: 'Artificial Intelligence',
      description: 'Machine learning, deep learning, NLP, and data science.',
      color: '#0ea5e9',
    },
    {
      name: 'Mathematics',
      description: 'Linear algebra, calculus, probability, and discrete mathematics.',
      color: '#10b981',
    },
    {
      name: 'Business & Management',
      description: 'Leadership, product strategy, finance, and entrepreneurship.',
      color: '#f59e0b',
    },
    {
      name: 'Literature & Fiction',
      description: 'Classic novels, contemporary fiction, and literary essays.',
      color: '#ec4899',
    },
    {
      name: 'Physics & Engineering',
      description: 'Quantum mechanics, electronics, and applied engineering principles.',
      color: '#6366f1',
    },
  ]);

  const [catCS, catAI, catMath, catBiz, catLit, catPhys] = categories;

  console.log('Creating catalog books...');
  const books = await Book.create([
    {
      title: 'Clean Code: A Handbook of Agile Software Craftsmanship',
      author: 'Robert C. Martin',
      isbn: '978-0132350884',
      category: catCS._id,
      publisher: 'Prentice Hall',
      publicationYear: 2008,
      description:
        'A foundational guide to writing readable, maintainable, and clean object-oriented software.',
      coverImage:
        'https://images.unsplash.com/photo-1532012197267-da84d127e765?auto=format&fit=crop&w=400&q=80',
      totalQuantity: 5,
      availableQuantity: 3,
      shelfNumber: 'CS-A12',
      qrCode: 'SLMS-BOOK-CLEANCODE01',
      borrowCount: 28,
    },
    {
      title: 'Designing Data-Intensive Applications',
      author: 'Martin Kleppmann',
      isbn: '978-1449373320',
      category: catCS._id,
      publisher: "O'Reilly Media",
      publicationYear: 2017,
      description:
        'Deep dive into distributed systems, replication, partitioning, batch and stream processing.',
      coverImage:
        'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=400&q=80',
      totalQuantity: 2,
      availableQuantity: 0,
      shelfNumber: 'CS-B04',
      qrCode: 'SLMS-BOOK-DDIA201702',
      borrowCount: 41,
    },
    {
      title: 'Introduction to Algorithms (CLRS)',
      author: 'Thomas H. Cormen, Charles E. Leiserson',
      isbn: '978-0262046305',
      category: catCS._id,
      publisher: 'MIT Press',
      publicationYear: 2022,
      description:
        'Comprehensive textbook covering data structures, graph algorithms, dynamic programming, and NP-completeness.',
      coverImage:
        'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=400&q=80',
      totalQuantity: 6,
      availableQuantity: 5,
      shelfNumber: 'CS-A01',
      qrCode: 'SLMS-BOOK-CLRS202203',
      borrowCount: 35,
    },
    {
      title: 'Deep Learning',
      author: 'Ian Goodfellow, Yoshua Bengio, Aaron Courville',
      isbn: '978-0262035613',
      category: catAI._id,
      publisher: 'MIT Press',
      publicationYear: 2016,
      description:
        'Mathematical and conceptual foundations of deep neural networks, CNNs, RNNs, and generative models.',
      coverImage:
        'https://images.unsplash.com/photo-1589998059171-988d887df646?auto=format&fit=crop&w=400&q=80',
      totalQuantity: 3,
      availableQuantity: 2,
      shelfNumber: 'AI-C08',
      qrCode: 'SLMS-BOOK-DEEP201604',
      borrowCount: 22,
    },
    {
      title: 'Hands-On Machine Learning with Scikit-Learn, Keras & TensorFlow',
      author: 'Aurélien Géron',
      isbn: '978-1098125974',
      category: catAI._id,
      publisher: "O'Reilly Media",
      publicationYear: 2022,
      description:
        'Practical machine learning techniques with end-to-end Python projects and production deployment.',
      coverImage:
        'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=400&q=80',
      totalQuantity: 4,
      availableQuantity: 3,
      shelfNumber: 'AI-C03',
      qrCode: 'SLMS-BOOK-HOML202205',
      borrowCount: 31,
    },
    {
      title: 'Linear Algebra Done Right',
      author: 'Sheldon Axler',
      isbn: '978-3031410253',
      category: catMath._id,
      publisher: 'Springer',
      publicationYear: 2024,
      description:
        'Modern determinant-free approach to vector spaces, eigenvalues, and inner product spaces.',
      coverImage:
        'https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=400&q=80',
      totalQuantity: 4,
      availableQuantity: 4,
      shelfNumber: 'MT-D02',
      qrCode: 'SLMS-BOOK-LINALG06',
      borrowCount: 15,
    },
    {
      title: 'Zero to One: Notes on Startups',
      author: 'Peter Thiel, Blake Masters',
      isbn: '978-0804139298',
      category: catBiz._id,
      publisher: 'Crown Business',
      publicationYear: 2014,
      description:
        'Insights on building innovative technology companies and creating new market categories.',
      coverImage:
        'https://images.unsplash.com/photo-1495446815901-a7297e633e8d?auto=format&fit=crop&w=400&q=80',
      totalQuantity: 3,
      availableQuantity: 3,
      shelfNumber: 'BZ-E11',
      qrCode: 'SLMS-BOOK-ZERO2ONE07',
      borrowCount: 19,
    },
    {
      title: 'Atomic Habits',
      author: 'James Clear',
      isbn: '978-0735211292',
      category: catBiz._id,
      publisher: 'Avery',
      publicationYear: 2018,
      description:
        'Evidence-backed framework for forming lasting good habits and breaking unproductive routines.',
      coverImage:
        'https://images.unsplash.com/photo-1519682337058-a94d519337bc?auto=format&fit=crop&w=400&q=80',
      totalQuantity: 4,
      availableQuantity: 4,
      shelfNumber: 'BZ-E02',
      qrCode: 'SLMS-BOOK-ATOMIC08',
      borrowCount: 27,
    },
    {
      title: '1984',
      author: 'George Orwell',
      isbn: '978-0451524935',
      category: catLit._id,
      publisher: 'Signet Classic',
      publicationYear: 1949,
      description:
        'Dystopian classic exploring surveillance, truth, and individual freedom in Oceania.',
      coverImage:
        'https://images.unsplash.com/photo-1476275466078-4007374efbbe?auto=format&fit=crop&w=400&q=80',
      totalQuantity: 5,
      availableQuantity: 5,
      shelfNumber: 'LT-F07',
      qrCode: 'SLMS-BOOK-1984ORWL09',
      borrowCount: 18,
    },
    {
      title: 'The Feynman Lectures on Physics (Vol. 1)',
      author: 'Richard P. Feynman',
      isbn: '978-0465024148',
      category: catPhys._id,
      publisher: 'Basic Books',
      publicationYear: 2011,
      description:
        'Iconic physics lectures covering mechanics, radiation, and heat with crystal clarity.',
      coverImage:
        'https://images.unsplash.com/photo-1532153975070-2e9ab71f1b14?auto=format&fit=crop&w=400&q=80',
      totalQuantity: 3,
      availableQuantity: 3,
      shelfNumber: 'PH-G05',
      qrCode: 'SLMS-BOOK-FEYNMAN10',
      borrowCount: 14,
    },
  ]);

  const [bClean, bDDIA, bCLRS, bDeep, bHOML, bLinAlg, bZero] = books;

  const day = 24 * 60 * 60 * 1000;
  const now = Date.now();

  console.log('Creating borrow records across active, overdue, and returned states...');
  const borrowRecords = await BorrowRecord.create([
    // Stu1 (Aarav): 1 active due soon + 1 overdue
    {
      book: bClean._id,
      student: stu1._id,
      issuedBy: lib1._id,
      issueDate: new Date(now - 12 * day),
      dueDate: new Date(now + 2 * day),
      status: 'issued',
      notes: 'Regular semester borrow',
    },
    {
      book: bDDIA._id,
      student: stu1._id,
      issuedBy: lib1._id,
      issueDate: new Date(now - 20 * day),
      dueDate: new Date(now - 6 * day),
      status: 'overdue',
      fineAmount: 30,
      overdueNotified: true,
    },
    // Stu2 (Ananya): 1 active DDIA (making DDIA availableQuantity = 0!), 1 active Deep Learning
    {
      book: bDDIA._id,
      student: stu2._id,
      issuedBy: lib1._id,
      issueDate: new Date(now - 5 * day),
      dueDate: new Date(now + 9 * day),
      status: 'issued',
    },
    {
      book: bDeep._id,
      student: stu2._id,
      issuedBy: lib1._id,
      issueDate: new Date(now - 4 * day),
      dueDate: new Date(now + 10 * day),
      status: 'issued',
    },
    // Stu3 (Karthik): 1 active Clean Code, 1 active HOML
    {
      book: bClean._id,
      student: stu3._id,
      issuedBy: lib1._id,
      issueDate: new Date(now - 3 * day),
      dueDate: new Date(now + 11 * day),
      status: 'issued',
    },
    {
      book: bHOML._id,
      student: stu3._id,
      issuedBy: lib1._id,
      issueDate: new Date(now - 7 * day),
      dueDate: new Date(now + 7 * day),
      status: 'issued',
    },
    // Stu4 (Sneha): 1 active CLRS
    {
      book: bCLRS._id,
      student: stu4._id,
      issuedBy: lib1._id,
      issueDate: new Date(now - 2 * day),
      dueDate: new Date(now + 12 * day),
      status: 'issued',
    },
    // Historical returned records across previous months for realistic analytics charts
    {
      book: bCLRS._id,
      student: stu1._id,
      issuedBy: lib1._id,
      returnedTo: lib1._id,
      issueDate: new Date(now - 38 * day),
      dueDate: new Date(now - 24 * day),
      returnDate: new Date(now - 20 * day),
      status: 'returned',
      fineAmount: 20,
    },
    {
      book: bLinAlg._id,
      student: stu2._id,
      issuedBy: lib1._id,
      returnedTo: lib1._id,
      issueDate: new Date(now - 52 * day),
      dueDate: new Date(now - 38 * day),
      returnDate: new Date(now - 40 * day),
      status: 'returned',
    },
    {
      book: bZero._id,
      student: stu3._id,
      issuedBy: lib1._id,
      returnedTo: lib1._id,
      issueDate: new Date(now - 80 * day),
      dueDate: new Date(now - 66 * day),
      returnDate: new Date(now - 68 * day),
      status: 'returned',
    },
    {
      book: bHOML._id,
      student: stu1._id,
      issuedBy: lib1._id,
      returnedTo: lib1._id,
      issueDate: new Date(now - 110 * day),
      dueDate: new Date(now - 96 * day),
      returnDate: new Date(now - 97 * day),
      status: 'returned',
    },
    {
      book: bDeep._id,
      student: stu4._id,
      issuedBy: lib1._id,
      returnedTo: lib1._id,
      issueDate: new Date(now - 135 * day),
      dueDate: new Date(now - 121 * day),
      returnDate: new Date(now - 122 * day),
      status: 'returned',
    },
  ]);

  console.log('Creating fines...');
  await Fine.create([
    {
      borrowRecord: borrowRecords[1]._id,
      student: stu1._id,
      book: bDDIA._id,
      daysOverdue: 6,
      ratePerDay: 5,
      amount: 30,
      status: 'pending',
    },
    {
      borrowRecord: borrowRecords[7]._id,
      student: stu1._id,
      book: bCLRS._id,
      daysOverdue: 4,
      ratePerDay: 5,
      amount: 20,
      status: 'paid',
      paidAt: new Date(now - 20 * day),
      paidBy: lib1._id,
      paymentMethod: 'upi',
      transactionRef: 'UPI-2026-88412',
      notes: 'Cleared at circulation desk',
    },
  ]);

  console.log('Creating reservations on unavailable book (DDIA)...');
  await Reservation.create([
    {
      book: bDDIA._id,
      student: stu3._id,
      status: 'waiting',
      notes: 'Need for distributed systems seminar',
    },
    {
      book: bDDIA._id,
      student: stu4._id,
      status: 'waiting',
      notes: 'Exam reference',
    },
  ]);

  console.log('Creating initial notifications...');
  await Notification.create([
    {
      recipient: stu1._id,
      type: 'overdue',
      title: 'Overdue Book Alert',
      message:
        '"Designing Data-Intensive Applications" is overdue by 6 day(s). Current fine: ₹30 (₹5/day).',
      relatedBook: bDDIA._id,
      relatedBorrow: borrowRecords[1]._id,
    },
    {
      recipient: stu1._id,
      type: 'due_reminder',
      title: 'Upcoming Return Deadline',
      message:
        '"Clean Code: A Handbook of Agile Software Craftsmanship" is due in 2 days.',
      relatedBook: bClean._id,
      relatedBorrow: borrowRecords[0]._id,
    },
    {
      recipient: stu3._id,
      type: 'book_issued',
      title: 'Book Issued Successfully',
      message:
        '"Hands-On Machine Learning" has been issued to you for 14 days.',
      relatedBook: bHOML._id,
      relatedBorrow: borrowRecords[5]._id,
    },
  ]);

  console.log('Creating activity logs...');
  await ActivityLog.create([
    {
      user: admin._id,
      action: 'SYSTEM_SEEDED',
      entityType: 'Auth',
      description: 'Initialized Smart Library demo dataset',
    },
    {
      user: lib1._id,
      action: 'BOOK_ISSUED',
      entityType: 'BorrowRecord',
      entityId: borrowRecords[0]._id,
      description: `Issued "${bClean.title}" to ${stu1.name} (${stu1.memberId})`,
    },
    {
      user: lib1._id,
      action: 'FINE_PAID',
      entityType: 'Fine',
      description: `Marked fine of ₹20 paid for ${stu1.name} (UPI)`,
    },
  ]);

  console.log('\nSeed completed successfully!');
  console.log('Demo Accounts (password for all: Password@123):');
  console.log('  Admin:     admin@library.edu');
  console.log('  Librarian: librarian@library.edu');
  console.log('  Student:   student@library.edu');
  process.exit(0);
};

seedData().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
