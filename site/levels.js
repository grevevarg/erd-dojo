/*
 * Level definitions.
 *
 * Text fields are either a plain string or { en, sv }.
 *
 * columns: [name, type, flags]  flags: pk fk uk null (space separated)
 * one:     the singular noun for one row, used in hints ("For one employee, ...").
 *          The Swedish form includes its article ("en anställd").
 * rels:    child = table holding the foreign key, parent = referenced table.
 *          childEnd  = marker drawn next to the child table
 *          parentEnd = marker drawn next to the parent table
 * Every relationship's cardinality and optionality must follow from the rules
 * text alone, so each level has exactly one correct answer.
 */
window.ERD_LEVELS = [
  {
    id: 1,
    title: { en: 'Departments', sv: 'Avdelningar' },
    difficulty: { en: 'Warm-up', sv: 'Uppvärmning' },
    concept: {
      en: 'Every line has a symbol at <em>both</em> ends. The symbol next to a table answers one question: ' +
        '<em>“For one row on the other side, how many rows of this table can there be? Can it be zero?”</em>',
      sv: 'Varje linje har en symbol i <em>båda</em> ändarna. Symbolen bredvid en tabell svarar på en fråga: ' +
        '<em>”För en rad på andra sidan, hur många rader i den här tabellen kan det finnas? Får det vara noll?”</em>',
    },
    intro: {
      en: 'A small company saves which department each employee works in.',
      sv: 'Ett litet företag sparar vilken avdelning varje anställd jobbar på.',
    },
    rules: {
      en: [
        'Each employee works in exactly one department.',
        'A department can have many employees. A new department has no employees yet.',
      ],
      sv: [
        'Varje anställd jobbar på exakt en avdelning.',
        'En avdelning kan ha många anställda. En ny avdelning har inga anställda än.',
      ],
    },
    starter: {
      en:
        '# Write one connection for each relationship.\n' +
        '#\n' +
        '#   table_a -> table_b: label {\n' +
        '#     source-arrowhead.shape: cf-...   # symbol next to table_a\n' +
        '#     target-arrowhead.shape: cf-...   # symbol next to table_b\n' +
        '#   }\n' +
        '#\n' +
        '# Tip: click a table or column on the canvas to add its name here.\n\n',
      sv:
        '# Skriv en koppling för varje relation.\n' +
        '#\n' +
        '#   tabell_a -> tabell_b: etikett {\n' +
        '#     source-arrowhead.shape: cf-...   # symbol vid tabell_a\n' +
        '#     target-arrowhead.shape: cf-...   # symbol vid tabell_b\n' +
        '#   }\n' +
        '#\n' +
        '# Tips: klicka på en tabell eller kolumn på ytan för att lägga till namnet här.\n\n',
    },
    tables: [
      { name: 'employees', one: { en: 'employee', sv: 'en anställd' }, pos: [40, 60], columns: [
        ['id', 'int', 'pk'],
        ['name', 'varchar'],
        ['department_id', 'int', 'fk'],
      ] },
      { name: 'departments', one: { en: 'department', sv: 'en avdelning' }, pos: [440, 90], columns: [
        ['id', 'int', 'pk'],
        ['name', 'varchar'],
      ] },
    ],
    rels: [
      { child: 'employees', fk: 'department_id', parent: 'departments', pk: 'id',
        childEnd: 'cf-many', parentEnd: 'cf-one-required', label: { en: 'works in', sv: 'jobbar på' } },
    ],
  },

  {
    id: 2,
    title: { en: 'Blog', sv: 'Blogg' },
    difficulty: { en: 'Easy', sv: 'Lätt' },
    concept: {
      en: 'Zero is allowed. A <em>circle</em> on the line means “zero is OK”. If a foreign key can be ' +
        '<code>NULL</code> (empty), the row does not have to point at anything. So the other end gets a circle.',
      sv: 'Noll är tillåtet. En <em>cirkel</em> på linjen betyder ”noll går bra”. Om en främmande nyckel får vara ' +
        '<code>NULL</code> (tom) behöver raden inte peka på något. Då får andra änden en cirkel.',
    },
    intro: {
      en: 'A blog has users, posts and comments. Visitors without an account (guests) can also comment.',
      sv: 'En blogg har användare, inlägg och kommentarer. Besökare utan konto (gäster) kan också kommentera.',
    },
    rules: {
      en: [
        'Each post has exactly one author (a user). A user can write many posts, or none.',
        'Each comment is on exactly one post. A post can have many comments, or none.',
        'A comment has zero or one author (a user). Comments from guests have no author. A user can write many comments, or none.',
      ],
      sv: [
        'Varje inlägg har exakt en författare (en användare). En användare kan skriva många inlägg, eller inga.',
        'Varje kommentar hör till exakt ett inlägg. Ett inlägg kan ha många kommentarer, eller inga.',
        'En kommentar har noll eller en författare (en användare). Kommentarer från gäster har ingen författare. En användare kan skriva många kommentarer, eller inga.',
      ],
    },
    starter: {
      en: '# One connection for each relationship. Three to go.\n\n',
      sv: '# En koppling för varje relation. Tre stycken.\n\n',
    },
    tables: [
      { name: 'users', one: { en: 'user', sv: 'en användare' }, pos: [40, 170], columns: [
        ['id', 'int', 'pk'],
        ['username', 'varchar', 'uk'],
        ['email', 'varchar'],
      ] },
      { name: 'posts', one: { en: 'post', sv: 'ett inlägg' }, pos: [400, 40], columns: [
        ['id', 'int', 'pk'],
        ['author_id', 'int', 'fk'],
        ['title', 'varchar'],
        ['published_at', 'timestamp'],
      ] },
      { name: 'comments', one: { en: 'comment', sv: 'en kommentar' }, pos: [760, 230], columns: [
        ['id', 'int', 'pk'],
        ['post_id', 'int', 'fk'],
        ['author_id', 'int', 'fk null'],
        ['body', 'text'],
      ] },
    ],
    rels: [
      { child: 'posts', fk: 'author_id', parent: 'users', pk: 'id',
        childEnd: 'cf-many', parentEnd: 'cf-one-required', label: { en: 'written by', sv: 'skrivet av' } },
      { child: 'comments', fk: 'post_id', parent: 'posts', pk: 'id',
        childEnd: 'cf-many', parentEnd: 'cf-one-required', label: { en: 'on', sv: 'på' } },
      { child: 'comments', fk: 'author_id', parent: 'users', pk: 'id',
        childEnd: 'cf-many', parentEnd: 'cf-one', label: { en: 'written by', sv: 'skriven av' } },
    ],
  },

  {
    id: 3,
    title: { en: 'Web shop', sv: 'Webbutik' },
    difficulty: { en: 'Easy', sv: 'Lätt' },
    concept: {
      en: 'A bar and a crow’s foot together mean <em>one or more</em> (never zero). Look at <code>order_lines</code>: ' +
        'it sits between orders and products. An order has many products, and a product can be in many orders. ' +
        'The table in the middle splits that into two simple one-to-many links.',
      sv: 'Ett streck och en kråkfot tillsammans betyder <em>en eller flera</em> (aldrig noll). Titta på <code>order_lines</code>: ' +
        'den ligger mellan ordrar och produkter. En order har många produkter, och en produkt kan finnas i många ordrar. ' +
        'Tabellen i mitten delar upp det i två enkla ett-till-många-kopplingar.',
    },
    intro: {
      en: 'An online shop saves its customers, their orders, and which products are in each order.',
      sv: 'En nätbutik sparar sina kunder, deras ordrar och vilka produkter som finns i varje order.',
    },
    rules: {
      en: [
        'Each order belongs to exactly one customer.',
        'A customer is only saved when they place their first order. So every customer has at least one order.',
        'An order has one or more order lines. Each order line belongs to exactly one order.',
        'Each order line is for exactly one product. A product can be on many order lines. A new product may not be on any yet.',
      ],
      sv: [
        'Varje order tillhör exakt en kund.',
        'En kund sparas först när hen lägger sin första order. Därför har varje kund minst en order.',
        'En order har en eller flera orderrader. Varje orderrad tillhör exakt en order.',
        'Varje orderrad gäller exakt en produkt. En produkt kan finnas på många orderrader. En ny produkt finns kanske inte på någon än.',
      ],
    },
    tables: [
      { name: 'customers', one: { en: 'customer', sv: 'en kund' }, pos: [40, 60], columns: [
        ['id', 'int', 'pk'],
        ['name', 'varchar'],
        ['email', 'varchar', 'uk'],
      ] },
      { name: 'orders', one: { en: 'order', sv: 'en order' }, pos: [380, 60], columns: [
        ['id', 'int', 'pk'],
        ['customer_id', 'int', 'fk'],
        ['placed_at', 'timestamp'],
      ] },
      { name: 'order_lines', one: { en: 'order line', sv: 'en orderrad' }, pos: [720, 200], columns: [
        ['order_id', 'int', 'pk fk'],
        ['product_id', 'int', 'pk fk'],
        ['quantity', 'int'],
      ] },
      { name: 'products', one: { en: 'product', sv: 'en produkt' }, pos: [1060, 60], columns: [
        ['id', 'int', 'pk'],
        ['name', 'varchar'],
        ['price', 'decimal'],
      ] },
    ],
    rels: [
      { child: 'orders', fk: 'customer_id', parent: 'customers', pk: 'id',
        childEnd: 'cf-many-required', parentEnd: 'cf-one-required', label: { en: 'placed by', sv: 'lagd av' } },
      { child: 'order_lines', fk: 'order_id', parent: 'orders', pk: 'id',
        childEnd: 'cf-many-required', parentEnd: 'cf-one-required', label: { en: 'part of', sv: 'del av' } },
      { child: 'order_lines', fk: 'product_id', parent: 'products', pk: 'id',
        childEnd: 'cf-many', parentEnd: 'cf-one-required', label: { en: 'for', sv: 'gäller' } },
    ],
  },

  {
    id: 4,
    title: { en: 'University', sv: 'Universitet' },
    difficulty: { en: 'Medium', sv: 'Medel' },
    concept: {
      en: 'One-to-one and many-to-many. A foreign key marked <code>UQ</code> (unique) can only appear once, ' +
        'so its “many” side becomes “one”. A table in the middle with two foreign keys links two tables many-to-many.',
      sv: 'Ett-till-ett och många-till-många. En främmande nyckel märkt <code>UQ</code> (unik) kan bara finnas en gång, ' +
        'så dess ”många”-sida blir ”en”. En tabell i mitten med två främmande nycklar kopplar ihop två tabeller många-till-många.',
    },
    intro: {
      en: 'A university saves students, student cards, courses, teachers, and which student takes which course.',
      sv: 'Ett universitet sparar studenter, studentkort, kurser, lärare och vilken student som läser vilken kurs.',
    },
    rules: {
      en: [
        'Each student card belongs to exactly one student. A student has zero or one card (some have not picked theirs up yet).',
        'An enrollment connects exactly one student to exactly one course.',
        'A student can have many enrollments, or none. A course can have many enrollments, or none.',
        'Each course has exactly one teacher. Each teacher teaches at least one course.',
      ],
      sv: [
        'Varje studentkort tillhör exakt en student. En student har noll eller ett kort (vissa har inte hämtat sitt än).',
        'En registrering (enrollment) kopplar exakt en student till exakt en kurs.',
        'En student kan ha många registreringar, eller inga. En kurs kan ha många registreringar, eller inga.',
        'Varje kurs har exakt en lärare. Varje lärare undervisar minst en kurs.',
      ],
    },
    tables: [
      { name: 'teachers', one: { en: 'teacher', sv: 'en lärare' }, pos: [40, 40], columns: [
        ['id', 'int', 'pk'],
        ['name', 'varchar'],
      ] },
      { name: 'courses', one: { en: 'course', sv: 'en kurs' }, pos: [380, 40], columns: [
        ['id', 'int', 'pk'],
        ['title', 'varchar'],
        ['credits', 'int'],
        ['teacher_id', 'int', 'fk'],
      ] },
      { name: 'enrollments', one: { en: 'enrollment', sv: 'en registrering' }, pos: [720, 210], columns: [
        ['student_id', 'int', 'pk fk'],
        ['course_id', 'int', 'pk fk'],
        ['grade', 'varchar'],
      ] },
      { name: 'students', one: { en: 'student', sv: 'en student' }, pos: [1060, 40], columns: [
        ['id', 'int', 'pk'],
        ['name', 'varchar'],
      ] },
      { name: 'student_cards', one: { en: 'student card', sv: 'ett studentkort' }, pos: [1060, 260], columns: [
        ['id', 'int', 'pk'],
        ['student_id', 'int', 'fk uk'],
        ['issued_at', 'date'],
      ] },
    ],
    rels: [
      { child: 'student_cards', fk: 'student_id', parent: 'students', pk: 'id',
        childEnd: 'cf-one', parentEnd: 'cf-one-required', label: { en: 'belongs to', sv: 'tillhör' } },
      { child: 'enrollments', fk: 'student_id', parent: 'students', pk: 'id',
        childEnd: 'cf-many', parentEnd: 'cf-one-required', label: { en: 'of', sv: 'för' } },
      { child: 'enrollments', fk: 'course_id', parent: 'courses', pk: 'id',
        childEnd: 'cf-many', parentEnd: 'cf-one-required', label: { en: 'in', sv: 'i' } },
      { child: 'courses', fk: 'teacher_id', parent: 'teachers', pk: 'id',
        childEnd: 'cf-many-required', parentEnd: 'cf-one-required', label: { en: 'taught by', sv: 'undervisas av' } },
    ],
  },

  {
    id: 5,
    title: { en: 'Org chart', sv: 'Organisationsschema' },
    difficulty: { en: 'Hard', sv: 'Svår' },
    concept: {
      en: 'A table can link to itself. Two tables can also be linked more than once. In both cases, write the exact columns ' +
        '(<code>table.column -> table.column</code>) so it is clear which link each line is.',
      sv: 'En tabell kan kopplas till sig själv. Två tabeller kan också kopplas ihop mer än en gång. I båda fallen skriver du ut kolumnerna ' +
        '(<code>tabell.kolumn -> tabell.kolumn</code>) så att det syns vilken koppling varje linje är.',
    },
    intro: {
      en: 'A company saves its departments, who is whose boss, and who works on which project.',
      sv: 'Ett företag sparar sina avdelningar, vem som är chef över vem, och vem som jobbar i vilket projekt.',
    },
    rules: {
      en: [
        'Each employee works in exactly one department. Each department has at least one employee.',
        'A department is led by zero or one employee (the head). The job can be empty. An employee leads zero or one department.',
        'Each employee has zero or one manager. The manager is also an employee. The CEO has no manager. An employee can manage many other employees, or none.',
        'Each project belongs to exactly one department. A department can have many projects, or none.',
        'An assignment puts exactly one employee on exactly one project. Each project has at least one assignment. An employee can have many assignments, or none.',
      ],
      sv: [
        'Varje anställd jobbar på exakt en avdelning. Varje avdelning har minst en anställd.',
        'En avdelning leds av noll eller en anställd (avdelningschefen). Tjänsten kan vara tom. En anställd leder noll eller en avdelning.',
        'Varje anställd har noll eller en chef. Chefen är också en anställd. VD:n har ingen chef. En anställd kan vara chef över många andra, eller inga.',
        'Varje projekt tillhör exakt en avdelning. En avdelning kan ha många projekt, eller inga.',
        'En tilldelning (assignment) sätter exakt en anställd på exakt ett projekt. Varje projekt har minst en tilldelning. En anställd kan ha många tilldelningar, eller inga.',
      ],
    },
    tables: [
      { name: 'departments', one: { en: 'department', sv: 'en avdelning' }, pos: [420, 40], columns: [
        ['id', 'int', 'pk'],
        ['name', 'varchar'],
        ['head_id', 'int', 'fk uk null'],
      ] },
      { name: 'employees', one: { en: 'employee', sv: 'en anställd' }, pos: [40, 300], columns: [
        ['id', 'int', 'pk'],
        ['name', 'varchar'],
        ['department_id', 'int', 'fk'],
        ['manager_id', 'int', 'fk null'],
      ] },
      { name: 'projects', one: { en: 'project', sv: 'ett projekt' }, pos: [800, 40], columns: [
        ['id', 'int', 'pk'],
        ['name', 'varchar'],
        ['department_id', 'int', 'fk'],
      ] },
      { name: 'assignments', one: { en: 'assignment', sv: 'en tilldelning' }, pos: [800, 320], columns: [
        ['employee_id', 'int', 'pk fk'],
        ['project_id', 'int', 'pk fk'],
        ['role', 'varchar'],
      ] },
    ],
    rels: [
      { child: 'employees', fk: 'department_id', parent: 'departments', pk: 'id',
        childEnd: 'cf-many-required', parentEnd: 'cf-one-required', label: { en: 'works in', sv: 'jobbar på' } },
      { child: 'departments', fk: 'head_id', parent: 'employees', pk: 'id',
        childEnd: 'cf-one', parentEnd: 'cf-one', label: { en: 'led by', sv: 'leds av' } },
      { child: 'employees', fk: 'manager_id', parent: 'employees', pk: 'id',
        childEnd: 'cf-many', parentEnd: 'cf-one', label: { en: 'reports to', sv: 'har chef' },
        childQ: {
          en: 'For one manager, how many employees can report to them',
          sv: 'För en chef, hur många anställda kan ha hen som chef',
        },
        parentQ: {
          en: 'For one employee, how many managers can they have',
          sv: 'För en anställd, hur många chefer kan hen ha',
        } },
      { child: 'projects', fk: 'department_id', parent: 'departments', pk: 'id',
        childEnd: 'cf-many', parentEnd: 'cf-one-required', label: { en: 'owned by', sv: 'ägs av' } },
      { child: 'assignments', fk: 'employee_id', parent: 'employees', pk: 'id',
        childEnd: 'cf-many', parentEnd: 'cf-one-required', label: { en: 'of', sv: 'för' } },
      { child: 'assignments', fk: 'project_id', parent: 'projects', pk: 'id',
        childEnd: 'cf-many-required', parentEnd: 'cf-one-required', label: { en: 'on', sv: 'på' } },
    ],
  },

  {
    id: 6,
    title: { en: 'Airline', sv: 'Flygbolag' },
    difficulty: { en: 'Expert', sv: 'Expert' },
    concept: {
      en: 'Everything at once. No hints this time. Each sentence below tells you one end of one line.',
      sv: 'Allt på en gång. Inga tips den här gången. Varje mening nedan avgör en ände av en linje.',
    },
    intro: {
      en: 'SkyLark Air needs a database for its bookings and flights.',
      sv: 'SkyLark Air behöver en databas för sina bokningar och flygningar.',
    },
    prose: true,
    rules: {
      en: [
        'Each flight leaves from exactly one airport and lands at exactly one airport. An airport can have many flights leaving from it, or none. It can also have many flights landing at it, or none.',
        'The plane is picked late, so a flight has zero or one aircraft. An aircraft can fly many flights, or none yet.',
        'Each booking is made by exactly one passenger. A passenger can make many bookings, or none (someone else may have booked for them). Each booking has at least one ticket. Each ticket belongs to exactly one booking.',
        'Each ticket is for exactly one flight and exactly one passenger. A flight may have no tickets sold yet. A passenger is only saved when a ticket is made in their name, so every passenger has at least one ticket.',
        'A crew assignment connects exactly one crew member to exactly one flight. No flight leaves without crew, so each flight has at least one crew assignment. A crew member can have many assignments, or none.',
        'A crew member has zero or one mentor (another crew member). A crew member can mentor many others, or none.',
      ],
      sv: [
        'Varje flygning avgår från exakt en flygplats och landar på exakt en flygplats. En flygplats kan ha många avgående flygningar, eller inga. Den kan också ha många ankommande flygningar, eller inga.',
        'Flygplanet väljs sent, så en flygning har noll eller ett flygplan. Ett flygplan kan flyga många flygningar, eller inga än.',
        'Varje bokning görs av exakt en passagerare. En passagerare kan göra många bokningar, eller inga (någon annan kan ha bokat åt hen). Varje bokning har minst en biljett. Varje biljett tillhör exakt en bokning.',
        'Varje biljett gäller exakt en flygning och exakt en passagerare. En flygning kanske inte har sålt några biljetter än. En passagerare sparas först när en biljett skapas i hens namn, så varje passagerare har minst en biljett.',
        'Ett besättningsuppdrag (crew assignment) kopplar exakt en besättningsmedlem till exakt en flygning. Ingen flygning avgår utan besättning, så varje flygning har minst ett besättningsuppdrag. En besättningsmedlem kan ha många uppdrag, eller inga.',
        'En besättningsmedlem har noll eller en mentor (en annan besättningsmedlem). En besättningsmedlem kan vara mentor för många andra, eller inga.',
      ],
    },
    tables: [
      { name: 'airports', one: { en: 'airport', sv: 'en flygplats' }, pos: [40, 40], columns: [
        ['code', 'char(3)', 'pk'],
        ['name', 'varchar'],
        ['city', 'varchar'],
      ] },
      { name: 'aircraft', one: { en: 'aircraft', sv: 'ett flygplan' }, pos: [40, 330], columns: [
        ['id', 'int', 'pk'],
        ['model', 'varchar'],
        ['seats', 'int'],
      ] },
      { name: 'flights', one: { en: 'flight', sv: 'en flygning' }, pos: [380, 40], columns: [
        ['id', 'int', 'pk'],
        ['number', 'varchar'],
        ['origin_code', 'char(3)', 'fk'],
        ['destination_code', 'char(3)', 'fk'],
        ['aircraft_id', 'int', 'fk null'],
        ['departs_at', 'timestamp'],
      ] },
      { name: 'crew_assignments', one: { en: 'crew assignment', sv: 'ett besättningsuppdrag' }, pos: [380, 360], columns: [
        ['flight_id', 'int', 'pk fk'],
        ['crew_member_id', 'int', 'pk fk'],
        ['role', 'varchar'],
      ] },
      { name: 'tickets', one: { en: 'ticket', sv: 'en biljett' }, pos: [720, 40], columns: [
        ['id', 'int', 'pk'],
        ['booking_id', 'int', 'fk'],
        ['flight_id', 'int', 'fk'],
        ['passenger_id', 'int', 'fk'],
        ['seat', 'varchar'],
      ] },
      { name: 'crew_members', one: { en: 'crew member', sv: 'en besättningsmedlem' }, pos: [720, 330], columns: [
        ['id', 'int', 'pk'],
        ['name', 'varchar'],
        ['rank', 'varchar'],
        ['mentor_id', 'int', 'fk null'],
      ] },
      { name: 'bookings', one: { en: 'booking', sv: 'en bokning' }, pos: [1060, 40], columns: [
        ['id', 'int', 'pk'],
        ['reference', 'varchar', 'uk'],
        ['passenger_id', 'int', 'fk'],
        ['created_at', 'timestamp'],
      ] },
      { name: 'passengers', one: { en: 'passenger', sv: 'en passagerare' }, pos: [1060, 290], columns: [
        ['id', 'int', 'pk'],
        ['name', 'varchar'],
        ['passport_no', 'varchar', 'uk'],
      ] },
    ],
    rels: [
      { child: 'flights', fk: 'origin_code', parent: 'airports', pk: 'code',
        childEnd: 'cf-many', parentEnd: 'cf-one-required', label: { en: 'departs from', sv: 'avgår från' } },
      { child: 'flights', fk: 'destination_code', parent: 'airports', pk: 'code',
        childEnd: 'cf-many', parentEnd: 'cf-one-required', label: { en: 'arrives at', sv: 'landar på' } },
      { child: 'flights', fk: 'aircraft_id', parent: 'aircraft', pk: 'id',
        childEnd: 'cf-many', parentEnd: 'cf-one', label: { en: 'flown by', sv: 'flygs av' } },
      { child: 'bookings', fk: 'passenger_id', parent: 'passengers', pk: 'id',
        childEnd: 'cf-many', parentEnd: 'cf-one-required', label: { en: 'made by', sv: 'gjord av' } },
      { child: 'tickets', fk: 'booking_id', parent: 'bookings', pk: 'id',
        childEnd: 'cf-many-required', parentEnd: 'cf-one-required', label: { en: 'part of', sv: 'del av' } },
      { child: 'tickets', fk: 'flight_id', parent: 'flights', pk: 'id',
        childEnd: 'cf-many', parentEnd: 'cf-one-required', label: { en: 'for', sv: 'gäller' } },
      { child: 'tickets', fk: 'passenger_id', parent: 'passengers', pk: 'id',
        childEnd: 'cf-many-required', parentEnd: 'cf-one-required', label: { en: 'issued to', sv: 'utfärdad till' } },
      { child: 'crew_assignments', fk: 'flight_id', parent: 'flights', pk: 'id',
        childEnd: 'cf-many-required', parentEnd: 'cf-one-required', label: { en: 'on', sv: 'på' } },
      { child: 'crew_assignments', fk: 'crew_member_id', parent: 'crew_members', pk: 'id',
        childEnd: 'cf-many', parentEnd: 'cf-one-required', label: { en: 'of', sv: 'för' } },
      { child: 'crew_members', fk: 'mentor_id', parent: 'crew_members', pk: 'id',
        childEnd: 'cf-many', parentEnd: 'cf-one', label: { en: 'mentored by', sv: 'har mentor' },
        childQ: {
          en: 'For one mentor, how many crew members can they mentor',
          sv: 'För en mentor, hur många besättningsmedlemmar kan hen vara mentor för',
        },
        parentQ: {
          en: 'For one crew member, how many mentors can they have',
          sv: 'För en besättningsmedlem, hur många mentorer kan hen ha',
        } },
    ],
  },
];
