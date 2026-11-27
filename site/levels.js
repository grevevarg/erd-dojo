/*
 * Level definitions.
 *
 * columns: [name, type, flags]  flags: pk fk uk null (space separated)
 * rels:    child = table holding the foreign key, parent = referenced table.
 *          childEnd  = marker drawn next to the child table
 *          parentEnd = marker drawn next to the parent table
 * Every relationship's cardinality and optionality must follow from the rules
 * text alone, so each level has exactly one correct answer.
 */
window.ERD_LEVELS = [
  {
    id: 1,
    title: 'Departments',
    difficulty: 'Warm-up',
    concept:
      'Your first relationship. Every connection gets a marker at <em>both</em> ends. The marker next to a table answers: ' +
      '<em>for one row on the other side, how many rows of this table can there be — and is zero allowed?</em>',
    intro: 'A small company keeps track of which department each employee works in.',
    rules: [
      'Every employee works in exactly one department.',
      'A department can have any number of employees — newly created departments have none yet.',
    ],
    starter:
      '# Write one connection per relationship.\n' +
      '#\n' +
      '#   table_a -> table_b: label {\n' +
      '#     source-arrowhead.shape: cf-...   # marker next to table_a\n' +
      '#     target-arrowhead.shape: cf-...   # marker next to table_b\n' +
      '#   }\n' +
      '#\n' +
      '# Tip: click a table or column on the canvas to insert its name.\n\n',
    tables: [
      { name: 'employees', one: 'employee', pos: [40, 60], columns: [
        ['id', 'int', 'pk'],
        ['name', 'varchar'],
        ['department_id', 'int', 'fk'],
      ] },
      { name: 'departments', one: 'department', pos: [420, 90], columns: [
        ['id', 'int', 'pk'],
        ['name', 'varchar'],
      ] },
    ],
    rels: [
      { child: 'employees', fk: 'department_id', parent: 'departments', pk: 'id',
        childEnd: 'cf-many', parentEnd: 'cf-one-required', label: 'works in' },
    ],
  },

  {
    id: 2,
    title: 'Blog',
    difficulty: 'Easy',
    concept:
      'Optional participation. A <em>circle</em> means zero is allowed. A foreign key that may be ' +
      '<code>NULL</code> usually means the referenced side is optional.',
    intro: 'A blogging platform has registered users, posts and comments. Guests may comment without an account.',
    rules: [
      'Every post is written by exactly one user. A user can write any number of posts, or none.',
      'Every comment belongs to exactly one post. A post may have no comments at all, or many.',
      'A comment is written by at most one registered user — guest comments have no author. A user can write any number of comments, including none.',
    ],
    starter: '# One connection per relationship. Three to go.\n\n',
    tables: [
      { name: 'users', one: 'user', pos: [40, 170], columns: [
        ['id', 'int', 'pk'],
        ['username', 'varchar', 'uk'],
        ['email', 'varchar'],
      ] },
      { name: 'posts', one: 'post', pos: [380, 40], columns: [
        ['id', 'int', 'pk'],
        ['author_id', 'int', 'fk'],
        ['title', 'varchar'],
        ['published_at', 'timestamp'],
      ] },
      { name: 'comments', one: 'comment', pos: [720, 230], columns: [
        ['id', 'int', 'pk'],
        ['post_id', 'int', 'fk'],
        ['author_id', 'int', 'fk null'],
        ['body', 'text'],
      ] },
    ],
    rels: [
      { child: 'posts', fk: 'author_id', parent: 'users', pk: 'id',
        childEnd: 'cf-many', parentEnd: 'cf-one-required', label: 'written by' },
      { child: 'comments', fk: 'post_id', parent: 'posts', pk: 'id',
        childEnd: 'cf-many', parentEnd: 'cf-one-required', label: 'on' },
      { child: 'comments', fk: 'author_id', parent: 'users', pk: 'id',
        childEnd: 'cf-many', parentEnd: 'cf-one', label: 'written by' },
    ],
  },

  {
    id: 3,
    title: 'Web shop',
    difficulty: 'Easy',
    concept:
      'Mandatory “many”. A bar plus a crow’s foot means <em>one or more</em>. Notice how <code>order_lines</code> ' +
      'sits between orders and products — it resolves a many-to-many relationship into two one-to-many ones.',
    intro: 'An online shop records its customers, their orders, and which products each order contains.',
    rules: [
      'Every order is placed by exactly one customer.',
      'Customers are only registered when they place their first order, so every customer has placed at least one order.',
      'An order consists of one or more order lines. Every order line belongs to exactly one order.',
      'Every order line is for exactly one product. A product can appear on any number of order lines — brand-new products have never been ordered.',
    ],
    tables: [
      { name: 'customers', one: 'customer', pos: [40, 60], columns: [
        ['id', 'int', 'pk'],
        ['name', 'varchar'],
        ['email', 'varchar', 'uk'],
      ] },
      { name: 'orders', one: 'order', pos: [360, 60], columns: [
        ['id', 'int', 'pk'],
        ['customer_id', 'int', 'fk'],
        ['placed_at', 'timestamp'],
      ] },
      { name: 'order_lines', one: 'order line', pos: [680, 200], columns: [
        ['order_id', 'int', 'pk fk'],
        ['product_id', 'int', 'pk fk'],
        ['quantity', 'int'],
      ] },
      { name: 'products', one: 'product', pos: [1000, 60], columns: [
        ['id', 'int', 'pk'],
        ['name', 'varchar'],
        ['price', 'decimal'],
      ] },
    ],
    rels: [
      { child: 'orders', fk: 'customer_id', parent: 'customers', pk: 'id',
        childEnd: 'cf-many-required', parentEnd: 'cf-one-required', label: 'placed by' },
      { child: 'order_lines', fk: 'order_id', parent: 'orders', pk: 'id',
        childEnd: 'cf-many-required', parentEnd: 'cf-one-required', label: 'part of' },
      { child: 'order_lines', fk: 'product_id', parent: 'products', pk: 'id',
        childEnd: 'cf-many', parentEnd: 'cf-one-required', label: 'for' },
    ],
  },

  {
    id: 4,
    title: 'University',
    difficulty: 'Medium',
    concept:
      'One-to-one and many-to-many. A foreign key with a <code>UNIQUE</code> constraint can appear at most once, ' +
      'so its “many” side shrinks to “one”. A junction table with a composite primary key links two tables many-to-many.',
    intro: 'A university keeps track of students and their student cards, courses, teachers, and who is enrolled where.',
    rules: [
      'Each student card belongs to exactly one student. A student has at most one card — some have not collected theirs yet.',
      'An enrollment registers exactly one student on exactly one course.',
      'A student can have any number of enrollments, including none. A course can also have any number of enrollments, including none.',
      'Every course is taught by exactly one teacher, and every teacher teaches at least one course.',
    ],
    tables: [
      { name: 'teachers', one: 'teacher', pos: [40, 40], columns: [
        ['id', 'int', 'pk'],
        ['name', 'varchar'],
      ] },
      { name: 'courses', one: 'course', pos: [360, 40], columns: [
        ['id', 'int', 'pk'],
        ['title', 'varchar'],
        ['credits', 'int'],
        ['teacher_id', 'int', 'fk'],
      ] },
      { name: 'enrollments', one: 'enrollment', pos: [680, 210], columns: [
        ['student_id', 'int', 'pk fk'],
        ['course_id', 'int', 'pk fk'],
        ['grade', 'varchar'],
      ] },
      { name: 'students', one: 'student', pos: [1000, 40], columns: [
        ['id', 'int', 'pk'],
        ['name', 'varchar'],
      ] },
      { name: 'student_cards', one: 'student card', pos: [1000, 260], columns: [
        ['id', 'int', 'pk'],
        ['student_id', 'int', 'fk uk'],
        ['issued_at', 'date'],
      ] },
    ],
    rels: [
      { child: 'student_cards', fk: 'student_id', parent: 'students', pk: 'id',
        childEnd: 'cf-one', parentEnd: 'cf-one-required', label: 'belongs to' },
      { child: 'enrollments', fk: 'student_id', parent: 'students', pk: 'id',
        childEnd: 'cf-many', parentEnd: 'cf-one-required', label: 'of' },
      { child: 'enrollments', fk: 'course_id', parent: 'courses', pk: 'id',
        childEnd: 'cf-many', parentEnd: 'cf-one-required', label: 'in' },
      { child: 'courses', fk: 'teacher_id', parent: 'teachers', pk: 'id',
        childEnd: 'cf-many-required', parentEnd: 'cf-one-required', label: 'taught by' },
    ],
  },

  {
    id: 5,
    title: 'Org chart',
    difficulty: 'Hard',
    concept:
      'Self-references and parallel relationships. When two tables are linked more than once — or a table is linked ' +
      'to itself — connect the exact columns (<code>table.column -> table.column</code>) so it is clear which relationship each line is.',
    intro: 'A company models its departments, its management hierarchy, and who works on which project.',
    rules: [
      'Every employee works in exactly one department, and every department has at least one employee.',
      'A department is headed by at most one employee — the post can be vacant. An employee heads at most one department.',
      'Every employee reports to at most one manager, who is also an employee; the CEO reports to no one. An employee can manage any number of other employees, including none.',
      'Every project is owned by exactly one department. A department owns any number of projects, including none.',
      'An assignment puts exactly one employee on exactly one project. Every project has at least one assignment; an employee can have any number of assignments, including none.',
    ],
    tables: [
      { name: 'departments', one: 'department', pos: [400, 40], columns: [
        ['id', 'int', 'pk'],
        ['name', 'varchar'],
        ['head_id', 'int', 'fk uk null'],
      ] },
      { name: 'employees', one: 'employee', pos: [40, 300], columns: [
        ['id', 'int', 'pk'],
        ['name', 'varchar'],
        ['department_id', 'int', 'fk'],
        ['manager_id', 'int', 'fk null'],
      ] },
      { name: 'projects', one: 'project', pos: [760, 40], columns: [
        ['id', 'int', 'pk'],
        ['name', 'varchar'],
        ['department_id', 'int', 'fk'],
      ] },
      { name: 'assignments', one: 'assignment', pos: [760, 320], columns: [
        ['employee_id', 'int', 'pk fk'],
        ['project_id', 'int', 'pk fk'],
        ['role', 'varchar'],
      ] },
    ],
    rels: [
      { child: 'employees', fk: 'department_id', parent: 'departments', pk: 'id',
        childEnd: 'cf-many-required', parentEnd: 'cf-one-required', label: 'works in' },
      { child: 'departments', fk: 'head_id', parent: 'employees', pk: 'id',
        childEnd: 'cf-one', parentEnd: 'cf-one', label: 'headed by' },
      { child: 'employees', fk: 'manager_id', parent: 'employees', pk: 'id',
        childEnd: 'cf-many', parentEnd: 'cf-one', label: 'reports to',
        childQ: 'For one manager, how many employees can report to them',
        parentQ: 'For one employee, how many managers can they have' },
      { child: 'projects', fk: 'department_id', parent: 'departments', pk: 'id',
        childEnd: 'cf-many', parentEnd: 'cf-one-required', label: 'owned by' },
      { child: 'assignments', fk: 'employee_id', parent: 'employees', pk: 'id',
        childEnd: 'cf-many', parentEnd: 'cf-one-required', label: 'of' },
      { child: 'assignments', fk: 'project_id', parent: 'projects', pk: 'id',
        childEnd: 'cf-many-required', parentEnd: 'cf-one-required', label: 'on' },
    ],
  },

  {
    id: 6,
    title: 'Airline',
    difficulty: 'Expert',
    concept:
      'Everything at once. No hints about which concept applies where — every sentence below pins down one end of one relationship.',
    intro: 'SkyLark Air is designing the database behind its bookings and flight operations.',
    prose: true,
    rules: [
      'Every flight departs from exactly one airport and arrives at exactly one airport. An airport may be the origin of any number of flights, or none, and likewise the destination of any number of flights, or none.',
      'Aircraft are assigned late in planning, so a flight is operated by at most one aircraft. An aircraft may operate any number of flights, or none yet.',
      'A booking is made by exactly one passenger. A passenger may make any number of bookings — or none, if someone else booked for them. Each booking contains at least one ticket, and every ticket belongs to exactly one booking.',
      'A ticket is for exactly one flight and exactly one passenger. A flight may have no tickets sold yet. A passenger record is only created when a ticket is issued in their name, so every passenger holds at least one ticket.',
      'A crew assignment links exactly one crew member to exactly one flight. No flight departs without crew, so every flight has at least one crew assignment; a crew member may have any number of assignments, including none.',
      'Junior crew members are mentored by at most one other crew member. A crew member can mentor any number of colleagues, including none.',
    ],
    tables: [
      { name: 'airports', one: 'airport', pos: [40, 40], columns: [
        ['code', 'char(3)', 'pk'],
        ['name', 'varchar'],
        ['city', 'varchar'],
      ] },
      { name: 'aircraft', one: 'aircraft', pos: [40, 330], columns: [
        ['id', 'int', 'pk'],
        ['model', 'varchar'],
        ['seats', 'int'],
      ] },
      { name: 'flights', one: 'flight', pos: [360, 40], columns: [
        ['id', 'int', 'pk'],
        ['number', 'varchar'],
        ['origin_code', 'char(3)', 'fk'],
        ['destination_code', 'char(3)', 'fk'],
        ['aircraft_id', 'int', 'fk null'],
        ['departs_at', 'timestamp'],
      ] },
      { name: 'crew_assignments', one: 'crew assignment', pos: [360, 360], columns: [
        ['flight_id', 'int', 'pk fk'],
        ['crew_member_id', 'int', 'pk fk'],
        ['role', 'varchar'],
      ] },
      { name: 'tickets', one: 'ticket', pos: [680, 40], columns: [
        ['id', 'int', 'pk'],
        ['booking_id', 'int', 'fk'],
        ['flight_id', 'int', 'fk'],
        ['passenger_id', 'int', 'fk'],
        ['seat', 'varchar'],
      ] },
      { name: 'crew_members', one: 'crew member', pos: [680, 330], columns: [
        ['id', 'int', 'pk'],
        ['name', 'varchar'],
        ['rank', 'varchar'],
        ['mentor_id', 'int', 'fk null'],
      ] },
      { name: 'bookings', one: 'booking', pos: [1000, 40], columns: [
        ['id', 'int', 'pk'],
        ['reference', 'varchar', 'uk'],
        ['passenger_id', 'int', 'fk'],
        ['created_at', 'timestamp'],
      ] },
      { name: 'passengers', one: 'passenger', pos: [1000, 290], columns: [
        ['id', 'int', 'pk'],
        ['name', 'varchar'],
        ['passport_no', 'varchar', 'uk'],
      ] },
    ],
    rels: [
      { child: 'flights', fk: 'origin_code', parent: 'airports', pk: 'code',
        childEnd: 'cf-many', parentEnd: 'cf-one-required', label: 'departs from' },
      { child: 'flights', fk: 'destination_code', parent: 'airports', pk: 'code',
        childEnd: 'cf-many', parentEnd: 'cf-one-required', label: 'arrives at' },
      { child: 'flights', fk: 'aircraft_id', parent: 'aircraft', pk: 'id',
        childEnd: 'cf-many', parentEnd: 'cf-one', label: 'operated by' },
      { child: 'bookings', fk: 'passenger_id', parent: 'passengers', pk: 'id',
        childEnd: 'cf-many', parentEnd: 'cf-one-required', label: 'made by' },
      { child: 'tickets', fk: 'booking_id', parent: 'bookings', pk: 'id',
        childEnd: 'cf-many-required', parentEnd: 'cf-one-required', label: 'part of' },
      { child: 'tickets', fk: 'flight_id', parent: 'flights', pk: 'id',
        childEnd: 'cf-many', parentEnd: 'cf-one-required', label: 'for' },
      { child: 'tickets', fk: 'passenger_id', parent: 'passengers', pk: 'id',
        childEnd: 'cf-many-required', parentEnd: 'cf-one-required', label: 'issued to' },
      { child: 'crew_assignments', fk: 'flight_id', parent: 'flights', pk: 'id',
        childEnd: 'cf-many-required', parentEnd: 'cf-one-required', label: 'on' },
      { child: 'crew_assignments', fk: 'crew_member_id', parent: 'crew_members', pk: 'id',
        childEnd: 'cf-many', parentEnd: 'cf-one-required', label: 'of' },
      { child: 'crew_members', fk: 'mentor_id', parent: 'crew_members', pk: 'id',
        childEnd: 'cf-many', parentEnd: 'cf-one', label: 'mentored by',
        childQ: 'For one mentor, how many crew members can they mentor',
        parentQ: 'For one crew member, how many mentors can they have' },
    ],
  },
];
