export interface SeedSubject {
  code: string;
  name: string;
  department: string;
  description: string;
  accentHex: string;
}

export interface SeedQuestion {
  text: string;
  marks: number;
  explanation: string;
  options: { text: string; isCorrect: boolean }[];
}

export interface SeedQuiz {
  subjectCode: string;
  title: string;
  description: string;
  difficulty: 'Foundation' | 'Intermediate' | 'Advanced';
  durationMinutes: number;
  passingPercentage: number;
  isPublished: boolean;
  questions: SeedQuestion[];
}

export const SEED_SUBJECTS: SeedSubject[] = [
  {
    code: 'CS301',
    name: 'Java Programming',
    department: 'Computer Science',
    description: 'Object-oriented design, collections framework, streams, exception handling, and JVM memory.',
    accentHex: '#2563EB',
  },
  {
    code: 'CS302',
    name: 'Python Programming',
    department: 'Computer Science',
    description: 'Pythonic idioms, data structures, generators, decorators, and object-oriented modules.',
    accentHex: '#4F46E5',
  },
  {
    code: 'CS201',
    name: 'C Programming',
    department: 'Core Engineering',
    description: 'Pointers, dynamic memory management, structures, preprocessor directives, and low-level I/O.',
    accentHex: '#6D28D9',
  },
  {
    code: 'CS401',
    name: 'DBMS',
    department: 'Information Science',
    description: 'Relational algebra, normalization up to BCNF, SQL queries, indexing, and ACID transactions.',
    accentHex: '#1D4ED8',
  },
  {
    code: 'CS402',
    name: 'Computer Networks',
    department: 'Electronics & CS',
    description: 'OSI and TCP/IP layers, IPv4 subnetting, routing algorithms, congestion control, and DNS/HTTP.',
    accentHex: '#5B21B6',
  },
  {
    code: 'MA301',
    name: 'Mathematics',
    department: 'Applied Sciences',
    description: 'Linear algebra, eigenvalues, differential equations, discrete structures, and probability.',
    accentHex: '#3730A3',
  },
];

export const SEED_QUIZZES: SeedQuiz[] = [
  {
    subjectCode: 'CS301',
    title: 'Java Core & OOP Foundations',
    description: 'Assess encapsulation, inheritance, polymorphism, string immutability, and JVM runtime behavior.',
    difficulty: 'Foundation',
    durationMinutes: 8,
    passingPercentage: 50,
    isPublished: true,
    questions: [
      {
        text: 'Which keyword prevents a Java class from being subclassed?',
        marks: 2,
        explanation: 'Declaring a class as final stops any other class from extending it (for example, java.lang.String).',
        options: [
          { text: 'final', isCorrect: true },
          { text: 'static', isCorrect: false },
          { text: 'sealed', isCorrect: false },
          { text: 'abstract', isCorrect: false },
        ],
      },
      {
        text: 'Which memory area stores local variables and method call frames in the JVM?',
        marks: 2,
        explanation: 'Each JVM thread has its own stack storing frames, local primitives, and object references.',
        options: [
          { text: 'Heap memory', isCorrect: false },
          { text: 'JVM Thread Stack', isCorrect: true },
          { text: 'Metaspace', isCorrect: false },
          { text: 'String Constant Pool', isCorrect: false },
        ],
      },
      {
        text: 'What is the output of comparing two String objects with == when one is created with new String("AMC")?',
        marks: 2,
        explanation: 'The == operator checks reference identity; new String() allocates a distinct heap object.',
        options: [
          { text: 'true, because their characters match', isCorrect: false },
          { text: 'false, because they reference different objects', isCorrect: true },
          { text: 'Throws NullPointerException', isCorrect: false },
          { text: 'Compile-time error', isCorrect: false },
        ],
      },
      {
        text: 'Which interface must a class implement to be used in a Java try-with-resources statement?',
        marks: 2,
        explanation: 'AutoCloseable (or its sub-interface Closeable) enables automatic resource closing.',
        options: [
          { text: 'Serializable', isCorrect: false },
          { text: 'Comparable', isCorrect: false },
          { text: 'AutoCloseable', isCorrect: true },
          { text: 'Cloneable', isCorrect: false },
        ],
      },
      {
        text: 'Which Java 21 feature allows lightweight virtual threads managed by the JVM?',
        marks: 2,
        explanation: 'Project Loom virtual threads were finalized in Java 21 via Thread.ofVirtual() and Executors.newVirtualThreadPerTaskExecutor().',
        options: [
          { text: 'Virtual Threads', isCorrect: true },
          { text: 'Daemon Coroutines', isCorrect: false },
          { text: 'Parallel Fibers API', isCorrect: false },
          { text: 'Green Locks', isCorrect: false },
        ],
      },
    ],
  },
  {
    subjectCode: 'CS301',
    title: 'Java Collections & Streams Mastery',
    description: 'Deep dive into HashMap internals, ConcurrentHashMap, Stream pipelines, and Optional.',
    difficulty: 'Intermediate',
    durationMinutes: 10,
    passingPercentage: 60,
    isPublished: true,
    questions: [
      {
        text: 'What happens to a HashMap bucket in Java 8+ when collisions exceed the treeify threshold (8) and capacity is at least 64?',
        marks: 2,
        explanation: 'To avoid O(n) lookup degradation, HashMap converts the linked list bucket into a balanced Red-Black tree (O(log n)).',
        options: [
          { text: 'It becomes a Red-Black Tree', isCorrect: true },
          { text: 'It throws ConcurrentModificationException', isCorrect: false },
          { text: 'It converts to an ArrayList', isCorrect: false },
          { text: 'It drops the oldest keys', isCorrect: false },
        ],
      },
      {
        text: 'Which Stream operation is terminal and triggers evaluation of intermediate operations?',
        marks: 2,
        explanation: 'map, filter, and sorted are lazy intermediate operations; collect, count, and reduce are terminal.',
        options: [
          { text: 'filter()', isCorrect: false },
          { text: 'map()', isCorrect: false },
          { text: 'collect()', isCorrect: true },
          { text: 'peek()', isCorrect: false },
        ],
      },
      {
        text: 'Which collection preserves insertion order while forbidding duplicate elements?',
        marks: 2,
        explanation: 'LinkedHashSet combines a hash table with a doubly linked list to maintain insertion order without duplicates.',
        options: [
          { text: 'HashSet', isCorrect: false },
          { text: 'LinkedHashSet', isCorrect: true },
          { text: 'PriorityQueue', isCorrect: false },
          { text: 'TreeSet', isCorrect: false },
        ],
      },
      {
        text: 'If two objects are equal according to equals(), what must be true about their hashCode() values?',
        marks: 2,
        explanation: 'The Object contract guarantees equal objects must return the same hash code; unequal objects may collide.',
        options: [
          { text: 'They must be strictly different', isCorrect: false },
          { text: 'They must be identical', isCorrect: true },
          { text: 'One must be prime', isCorrect: false },
          { text: 'Hash codes are ignored by HashMap', isCorrect: false },
        ],
      },
      {
        text: 'Which method safely returns a fallback value on an Optional only when the Optional is empty, evaluating lazily?',
        marks: 2,
        explanation: 'orElseGet(Supplier) invokes the supplier lazily only when empty, whereas orElse() always evaluates its argument.',
        options: [
          { text: 'orElse()', isCorrect: false },
          { text: 'orElseGet()', isCorrect: true },
          { text: 'get()', isCorrect: false },
          { text: 'isPresent()', isCorrect: false },
        ],
      },
    ],
  },
  {
    subjectCode: 'CS302',
    title: 'Python Core Language & Data Structures',
    description: 'Test mutability, slicing, dictionaries, comprehensions, and exception flow in Python 3.',
    difficulty: 'Foundation',
    durationMinutes: 8,
    passingPercentage: 50,
    isPublished: true,
    questions: [
      {
        text: 'Which of the following Python built-in types is immutable?',
        marks: 2,
        explanation: 'Tuples cannot be modified in place after creation, unlike lists, sets, or dictionaries.',
        options: [
          { text: 'list', isCorrect: false },
          { text: 'dict', isCorrect: false },
          { text: 'tuple', isCorrect: true },
          { text: 'set', isCorrect: false },
        ],
      },
      {
        text: 'What does the expression "AMCE"[::-1] evaluate to in Python?',
        marks: 2,
        explanation: 'A slice step of -1 traverses the sequence from end to start, reversing the string.',
        options: [
          { text: 'ECMA', isCorrect: true },
          { text: 'AMCE', isCorrect: false },
          { text: 'AME', isCorrect: false },
          { text: 'IndexError', isCorrect: false },
        ],
      },
      {
        text: 'Which keyword is used to turn a normal Python function into a lazy generator?',
        marks: 2,
        explanation: 'Using yield suspends function state and produces values one at a time on iteration.',
        options: [
          { text: 'async', isCorrect: false },
          { text: 'yield', isCorrect: true },
          { text: 'return*', isCorrect: false },
          { text: 'defer', isCorrect: false },
        ],
      },
      {
        text: 'What is the average time complexity of checking membership (x in d) in a Python dict?',
        marks: 2,
        explanation: 'Python dictionaries are implemented as hash tables, giving O(1) average-case key lookup.',
        options: [
          { text: 'O(1)', isCorrect: true },
          { text: 'O(log n)', isCorrect: false },
          { text: 'O(n)', isCorrect: false },
          { text: 'O(n log n)', isCorrect: false },
        ],
      },
      {
        text: 'What is printed when two variables share a list: a = [1, 2]; b = a; b.append(3); print(len(a))?',
        marks: 2,
        explanation: 'Assignment binds b to the same list object as a, so mutating b also mutates a.',
        options: [
          { text: '2', isCorrect: false },
          { text: '3', isCorrect: true },
          { text: 'TypeError', isCorrect: false },
          { text: '0', isCorrect: false },
        ],
      },
    ],
  },
  {
    subjectCode: 'CS302',
    title: 'Python Decorators, OOP & Concurrency',
    description: 'Explore closures, dunder methods, context managers, and the Global Interpreter Lock.',
    difficulty: 'Advanced',
    durationMinutes: 10,
    passingPercentage: 60,
    isPublished: true,
    questions: [
      {
        text: 'Which special method controls what Python executes when entering a with statement?',
        marks: 2,
        explanation: 'Context managers implement __enter__ and __exit__ to acquire and clean up resources reliably.',
        options: [
          { text: '__init__', isCorrect: false },
          { text: '__enter__', isCorrect: true },
          { text: '__call__', isCorrect: false },
          { text: '__open__', isCorrect: false },
        ],
      },
      {
        text: 'In CPython, why do CPU-bound threads fail to scale across multiple cores?',
        marks: 2,
        explanation: 'The Global Interpreter Lock (GIL) allows only one thread to execute Python bytecode at a time.',
        options: [
          { text: 'Python lacks thread objects', isCorrect: false },
          { text: 'The Global Interpreter Lock (GIL)', isCorrect: true },
          { text: 'Memory paging is disabled', isCorrect: false },
          { text: 'Threads share no heap', isCorrect: false },
        ],
      },
      {
        text: 'Which decorator preserves the wrapped function name and docstring inside a custom decorator?',
        marks: 2,
        explanation: 'functools.wraps copies __name__, __doc__, and metadata from the original function to the wrapper.',
        options: [
          { text: '@functools.wraps', isCorrect: true },
          { text: '@functools.lru_cache', isCorrect: false },
          { text: '@classmethod', isCorrect: false },
          { text: '@property', isCorrect: false },
        ],
      },
      {
        text: 'What is the purpose of defining __slots__ on a Python class?',
        marks: 2,
        explanation: '__slots__ replaces the per-instance __dict__ with a compact fixed layout, reducing memory overhead.',
        options: [
          { text: 'Enable multiple inheritance', isCorrect: false },
          { text: 'Reduce per-instance memory by omitting __dict__', isCorrect: true },
          { text: 'Serialize objects to JSON automatically', isCorrect: false },
          { text: 'Make all methods static', isCorrect: false },
        ],
      },
      {
        text: 'Which module is standard for asynchronous single-threaded I/O using coroutines in Python?',
        marks: 2,
        explanation: 'asyncio provides event loops, tasks, and async/await primitives for concurrent I/O.',
        options: [
          { text: 'multiprocessing', isCorrect: false },
          { text: 'asyncio', isCorrect: true },
          { text: 'ctypes', isCorrect: false },
          { text: 'itertools', isCorrect: false },
        ],
      },
    ],
  },
  {
    subjectCode: 'CS201',
    title: 'C Pointers & Memory Management',
    description: 'Master pointer arithmetic, stack vs heap allocation, dangling pointers, and structs.',
    difficulty: 'Intermediate',
    durationMinutes: 9,
    passingPercentage: 55,
    isPublished: true,
    questions: [
      {
        text: 'Which standard library function allocates zero-initialized heap memory for an array of elements?',
        marks: 2,
        explanation: 'calloc(count, size) allocates memory and zeroes every byte, whereas malloc leaves memory uninitialized.',
        options: [
          { text: 'malloc()', isCorrect: false },
          { text: 'calloc()', isCorrect: true },
          { text: 'alloca()', isCorrect: false },
          { text: 'memset()', isCorrect: false },
        ],
      },
      {
        text: 'What happens if you dereference a pointer after calling free() on it?',
        marks: 2,
        explanation: 'Dereferencing a dangling pointer causes undefined behavior, which may corrupt memory or crash.',
        options: [
          { text: 'It always returns 0', isCorrect: false },
          { text: 'Undefined behavior', isCorrect: true },
          { text: 'It automatically reallocates', isCorrect: false },
          { text: 'It raises a catchable exception', isCorrect: false },
        ],
      },
      {
        text: 'On a 64-bit platform where sizeof(int) == 4, if int *p = 0x1000, what is p + 3?',
        marks: 2,
        explanation: 'Pointer arithmetic scales by sizeof(*p): 0x1000 + 3 * 4 = 0x100C.',
        options: [
          { text: '0x1003', isCorrect: false },
          { text: '0x100C', isCorrect: true },
          { text: '0x1018', isCorrect: false },
          { text: '0x1006', isCorrect: false },
        ],
      },
      {
        text: 'Which operator is used to access a struct member through a pointer to that struct?',
        marks: 2,
        explanation: 'The arrow operator (ptr->member) is shorthand for (*ptr).member.',
        options: [
          { text: '::', isCorrect: false },
          { text: '->', isCorrect: true },
          { text: '.', isCorrect: false },
          { text: '&', isCorrect: false },
        ],
      },
      {
        text: 'What does the static keyword do when applied to a global variable in C?',
        marks: 2,
        explanation: 'File-scope static gives the variable internal linkage, restricting visibility to its translation unit.',
        options: [
          { text: 'Limits its linkage to the current source file', isCorrect: true },
          { text: 'Places it on the heap', isCorrect: false },
          { text: 'Prevents modification at runtime', isCorrect: false },
          { text: 'Shares it across all object files', isCorrect: false },
        ],
      },
    ],
  },
  {
    subjectCode: 'CS401',
    title: 'DBMS Normalization & SQL Joins',
    description: 'Validate mastery of functional dependencies, 1NF–BCNF, SQL aggregations, and indexing.',
    difficulty: 'Intermediate',
    durationMinutes: 10,
    passingPercentage: 55,
    isPublished: true,
    questions: [
      {
        text: 'Which normal form eliminates all transitive dependencies of non-prime attributes on candidate keys?',
        marks: 2,
        explanation: 'Third Normal Form (3NF) removes transitive functional dependencies after satisfying 2NF.',
        options: [
          { text: '1NF', isCorrect: false },
          { text: '2NF', isCorrect: false },
          { text: '3NF', isCorrect: true },
          { text: '4NF', isCorrect: false },
        ],
      },
      {
        text: 'Which SQL clause filters grouped rows AFTER GROUP BY aggregation?',
        marks: 2,
        explanation: 'WHERE filters individual rows before grouping; HAVING filters aggregated groups.',
        options: [
          { text: 'WHERE', isCorrect: false },
          { text: 'HAVING', isCorrect: true },
          { text: 'DISTINCT', isCorrect: false },
          { text: 'ORDER BY', isCorrect: false },
        ],
      },
      {
        text: 'What does a LEFT JOIN return when a row in the left table has no matching row in the right table?',
        marks: 2,
        explanation: 'LEFT JOIN retains all rows from the left table and fills unmatched right-side columns with NULL.',
        options: [
          { text: 'The row is dropped', isCorrect: false },
          { text: 'Left row values with NULL for right table columns', isCorrect: true },
          { text: 'A foreign key error', isCorrect: false },
          { text: 'Only the primary key', isCorrect: false },
        ],
      },
      {
        text: 'Which ACID property ensures that committed transactions survive a system power failure?',
        marks: 2,
        explanation: 'Durability guarantees persisted write-ahead logs or disk commits are never lost after commit.',
        options: [
          { text: 'Atomicity', isCorrect: false },
          { text: 'Consistency', isCorrect: false },
          { text: 'Isolation', isCorrect: false },
          { text: 'Durability', isCorrect: true },
        ],
      },
      {
        text: 'Which index data structure is the default in MySQL InnoDB for efficient range queries?',
        marks: 2,
        explanation: 'B+ Trees store all row pointers in linked leaf nodes, making ordered range scans fast.',
        options: [
          { text: 'B+ Tree', isCorrect: true },
          { text: 'Binary Heap', isCorrect: false },
          { text: 'Trie', isCorrect: false },
          { text: 'Stack Array', isCorrect: false },
        ],
      },
    ],
  },
  {
    subjectCode: 'CS401',
    title: 'Transactions, Concurrency & Recovery',
    description: 'Two-phase locking, isolation anomalies, serializability, and write-ahead logging.',
    difficulty: 'Advanced',
    durationMinutes: 9,
    passingPercentage: 60,
    isPublished: true,
    questions: [
      {
        text: 'Reading uncommitted data written by another transaction that later rolls back is called a:',
        marks: 2,
        explanation: 'A dirty read observes tentative changes from an uncommitted transaction.',
        options: [
          { text: 'Dirty read', isCorrect: true },
          { text: 'Phantom read', isCorrect: false },
          { text: 'Lost update', isCorrect: false },
          { text: 'Cascade commit', isCorrect: false },
        ],
      },
      {
        text: 'What does Strict Two-Phase Locking (Strict 2PL) guarantee about locks?',
        marks: 2,
        explanation: 'Strict 2PL holds all exclusive locks until a transaction commits or aborts, preventing cascading aborts.',
        options: [
          { text: 'Deadlocks can never occur', isCorrect: false },
          { text: 'Exclusive locks are held until commit or abort', isCorrect: true },
          { text: 'Only read locks are used', isCorrect: false },
          { text: 'Indexes are rebuilt per transaction', isCorrect: false },
        ],
      },
      {
        text: 'What is the default transaction isolation level in MySQL InnoDB?',
        marks: 2,
        explanation: 'InnoDB defaults to REPEATABLE READ using MVCC snapshots and gap locks.',
        options: [
          { text: 'READ UNCOMMITTED', isCorrect: false },
          { text: 'READ COMMITTED', isCorrect: false },
          { text: 'REPEATABLE READ', isCorrect: true },
          { text: 'SERIALIZABLE', isCorrect: false },
        ],
      },
      {
        text: 'In SQL, which command permanently removes a table schema and all of its rows without firing DELETE triggers?',
        marks: 2,
        explanation: 'DROP TABLE removes both table definition and data pages immediately as a DDL operation.',
        options: [
          { text: 'DELETE FROM', isCorrect: false },
          { text: 'DROP TABLE', isCorrect: true },
          { text: 'ROLLBACK', isCorrect: false },
          { text: 'REVOKE', isCorrect: false },
        ],
      },
    ],
  },
  {
    subjectCode: 'CS402',
    title: 'Computer Networks & TCP/IP Stack',
    description: 'OSI layer responsibilities, TCP handshake, IPv4 CIDR subnetting, and application protocols.',
    difficulty: 'Foundation',
    durationMinutes: 8,
    passingPercentage: 50,
    isPublished: true,
    questions: [
      {
        text: 'Which OSI layer is responsible for logical addressing (IP) and packet routing?',
        marks: 2,
        explanation: 'Layer 3 (Network layer) handles IP addressing and forwarding packets across networks.',
        options: [
          { text: 'Data Link Layer', isCorrect: false },
          { text: 'Network Layer', isCorrect: true },
          { text: 'Transport Layer', isCorrect: false },
          { text: 'Session Layer', isCorrect: false },
        ],
      },
      {
        text: 'How many usable host IPv4 addresses exist in a /26 subnet?',
        marks: 2,
        explanation: 'A /26 leaves 6 host bits (64 addresses). Subtracting network and broadcast gives 62 usable hosts.',
        options: [
          { text: '30', isCorrect: false },
          { text: '62', isCorrect: true },
          { text: '64', isCorrect: false },
          { text: '126', isCorrect: false },
        ],
      },
      {
        text: 'What is the exact packet sequence of the TCP three-way handshake?',
        marks: 2,
        explanation: 'Client sends SYN, server replies SYN-ACK, and client finishes with ACK.',
        options: [
          { text: 'SYN -> ACK -> FIN', isCorrect: false },
          { text: 'SYN -> SYN-ACK -> ACK', isCorrect: true },
          { text: 'ACK -> SYN -> SYN-ACK', isCorrect: false },
          { text: 'HELLO -> OK -> ACK', isCorrect: false },
        ],
      },
      {
        text: 'Which protocol translates domain names like amc.edu.in into IP addresses?',
        marks: 2,
        explanation: 'Domain Name System (DNS) resolves human-readable hostnames to IPv4/IPv6 records.',
        options: [
          { text: 'DHCP', isCorrect: false },
          { text: 'ARP', isCorrect: false },
          { text: 'DNS', isCorrect: true },
          { text: 'ICMP', isCorrect: false },
        ],
      },
      {
        text: 'Which HTTP status code indicates a resource was successfully created on the server?',
        marks: 2,
        explanation: 'HTTP 201 Created is returned after POST/PUT requests that create a new server resource.',
        options: [
          { text: '200 OK', isCorrect: false },
          { text: '201 Created', isCorrect: true },
          { text: '204 No Content', isCorrect: false },
          { text: '304 Not Modified', isCorrect: false },
        ],
      },
    ],
  },
  {
    subjectCode: 'MA301',
    title: 'Linear Algebra & Discrete Mathematics',
    description: 'Matrix rank, eigenvalues, graph connectivity, permutations, and conditional probability.',
    difficulty: 'Intermediate',
    durationMinutes: 10,
    passingPercentage: 55,
    isPublished: true,
    questions: [
      {
        text: 'If A is a 3x3 matrix with determinant equal to 0, what can be concluded about A?',
        marks: 2,
        explanation: 'A zero determinant implies A is singular (non-invertible) and has linearly dependent rows/columns.',
        options: [
          { text: 'A is orthogonal', isCorrect: false },
          { text: 'A is singular and not invertible', isCorrect: true },
          { text: 'All eigenvalues are positive', isCorrect: false },
          { text: 'A has rank 3', isCorrect: false },
        ],
      },
      {
        text: 'The sum of the eigenvalues of any square matrix equals its:',
        marks: 2,
        explanation: 'The trace (sum of main diagonal elements) always equals the sum of eigenvalues.',
        options: [
          { text: 'Determinant', isCorrect: false },
          { text: 'Trace', isCorrect: true },
          { text: 'Rank', isCorrect: false },
          { text: 'Norm', isCorrect: false },
        ],
      },
      {
        text: 'How many edges are present in a simple tree with 12 vertices?',
        marks: 2,
        explanation: 'Any tree with n vertices has exactly n - 1 edges.',
        options: [
          { text: '10', isCorrect: false },
          { text: '11', isCorrect: true },
          { text: '12', isCorrect: false },
          { text: '24', isCorrect: false },
        ],
      },
      {
        text: 'Two fair six-sided dice are rolled. What is the probability that the sum is 7?',
        marks: 2,
        explanation: 'There are 6 favorable outcomes out of 36 total combinations: 6/36 = 1/6.',
        options: [
          { text: '1/6', isCorrect: true },
          { text: '1/9', isCorrect: false },
          { text: '1/12', isCorrect: false },
          { text: '5/36', isCorrect: false },
        ],
      },
      {
        text: 'In propositional logic, the contrapositive of P -> Q is logically equivalent to:',
        marks: 2,
        explanation: 'An implication P -> Q always shares the exact truth table of its contrapositive ~Q -> ~P.',
        options: [
          { text: 'Q -> P', isCorrect: false },
          { text: '~Q -> ~P', isCorrect: true },
          { text: '~P -> ~Q', isCorrect: false },
          { text: 'P && ~Q', isCorrect: false },
        ],
      },
    ],
  },
];

export const SEED_STUDENTS = [
  { fullName: 'Arjun Mehta', email: 'arjun.mehta@amc.edu.in', usn: '1AM23CS014', department: 'CSE', semester: 5 },
  { fullName: 'Priya Nair', email: 'priya.nair@amc.edu.in', usn: '1AM23CS028', department: 'CSE', semester: 5 },
  { fullName: 'Rohan Kulkarni', email: 'rohan.k@amc.edu.in', usn: '1AM23IS041', department: 'ISE', semester: 5 },
  { fullName: 'Ananya Sharma', email: 'ananya.s@amc.edu.in', usn: '1AM23AI019', department: 'AIML', semester: 3 },
  { fullName: 'Karthik Verma', email: 'karthik.v@amc.edu.in', usn: '1AM23EC009', department: 'ECE', semester: 7 },
  { fullName: 'Sneha Reddy', email: 'sneha.r@amc.edu.in', usn: '1AM23CS056', department: 'CSE', semester: 5 },
];
