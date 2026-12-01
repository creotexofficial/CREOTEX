/**
 * Initial Demo Data for Super Admin Panel
 */

export const INITIAL_ORDERS = [
  {
    id: "ORD-9485",
    customer: {
      name: "Vikramaditya Rathore",
      email: "vikram.robotics@iitd.ac.in",
      phone: "+91 98101 24590",
      address: "Dept of Mechanical Engineering, IIT Delhi, Hauz Khas",
      city: "New Delhi",
      state: "Delhi",
      pincode: "110016"
    },
    items: [
      {
        id: "custom-3d-9485",
        name: "Custom 3D Print: PG36_Planetary_Motor_Mount.stl",
        price: 680,
        quantity: 2,
        sku: "3DP-PETG-CF-BLK-8821",
        image: "filament-hyper-pla",
        category: "custom-3d-print",
        customConfig: {
          fileName: "PG36_Planetary_Motor_Mount.stl",
          serverFileName: "PG36_Planetary_Motor_Mount.stl",
          fileUrl: "/uploads/cad/PG36_Planetary_Motor_Mount.stl",
          downloadUrl: "/api/uploads/download/PG36_Planetary_Motor_Mount.stl",
          fileSize: "420.0 KB",
          fileType: "3d",
          material: "Tough PETG-CF (Carbon Fiber)",
          materialRate: "₹4.5/g",
          color: "Onyx Black",
          colorHex: "#1F2937",
          infill: "40% (Gyroid)",
          wallCount: "4 Walls (~1.6mm shell)",
          resolution: "0.16mm (Fine)",
          dimensions: "55 × 48 × 32 mm",
          scale: "100%",
          weight: "38g",
          customPrice: 680,
          rushDispatch: false,
          notes: "Print with 100% infill around motor collar mounting holes for high torque load."
        }
      }
    ],
    subtotal: 1360,
    discount: 0,
    shipping: 0,
    tax: 244.8,
    totalAmount: 1604.8,
    couponApplied: null,
    paymentMethod: "UPI (Verified)",
    paymentStatus: "Paid",
    orderStatus: "Processing",
    date: "2026-08-25 11:30",
    trackingNumber: "BLUEDART-8829104"
  },
  {
    id: "ORD-9484",
    customer: {
      name: "Kavita Nambiar",
      email: "kavita.maker@spacelab.in",
      phone: "+91 94471 88320",
      address: "Maker Lab, Technopark Campus, Karyavattom",
      city: "Thiruvananthapuram",
      state: "Kerala",
      pincode: "695581"
    },
    items: [
      {
        id: "custom-3d-9484",
        name: "Custom 3D Print: OmniWheel_Coupler_Hub.step",
        price: 1250,
        quantity: 4,
        sku: "3DP-PACF-GRY-9941",
        image: "filament-hyper-pla",
        category: "custom-3d-print",
        customConfig: {
          fileName: "OmniWheel_Coupler_Hub.step",
          serverFileName: "OmniWheel_Coupler_Hub.stl",
          fileUrl: "/uploads/cad/OmniWheel_Coupler_Hub.stl",
          downloadUrl: "/api/uploads/download/OmniWheel_Coupler_Hub.stl",
          fileSize: "680.0 KB",
          fileType: "3d",
          material: "Aerospace PA-CF (Nylon Carbon)",
          materialRate: "₹6.8/g",
          color: "Titanium Grey",
          colorHex: "#64748B",
          infill: "60% (Tri-Hexagon)",
          wallCount: "5 Walls (~2.0mm shell)",
          resolution: "0.12mm (Ultra Detail)",
          dimensions: "68 × 68 × 24 mm",
          scale: "100%",
          weight: "52g",
          customPrice: 1250,
          rushDispatch: true,
          notes: "Critical tolerance: Inner hex bore must fit 12mm shaft snugly."
        }
      }
    ],
    subtotal: 5000,
    discount: 500,
    shipping: 0,
    tax: 810,
    totalAmount: 5310,
    couponApplied: "ROBO10",
    paymentMethod: "Credit Card (Visa)",
    paymentStatus: "Paid",
    orderStatus: "Shipped",
    date: "2026-08-24 16:45",
    trackingNumber: "DELHIVERY-9938102"
  },
  {
    id: "ORD-9483",
    customer: {
      name: "Sameer Joshi",
      email: "sameer.j@pune-robotics.org",
      phone: "+91 98231 66540",
      address: "Plot 18, Electronic Sadan II, MIDC Bhosari",
      city: "Pune",
      state: "Maharashtra",
      pincode: "411026"
    },
    items: [
      {
        id: "custom-3d-9483",
        name: "Custom 3D Print: Robotics_Chassis_Bracket.stl",
        price: 490,
        quantity: 2,
        sku: "3DP-PLA-ORG-7712",
        image: "filament-hyper-pla",
        category: "custom-3d-print",
        customConfig: {
          fileName: "Robotics_Chassis_Bracket.stl",
          serverFileName: "Robotics_Chassis_Bracket.stl",
          fileUrl: "/uploads/cad/Robotics_Chassis_Bracket.stl",
          downloadUrl: "/api/uploads/download/Robotics_Chassis_Bracket.stl",
          fileSize: "310.5 KB",
          fileType: "3d",
          material: "High-Speed PLA+",
          materialRate: "₹3.5/g",
          color: "Creotex Signal Orange",
          colorHex: "#F97316",
          infill: "30% (Gyroid)",
          wallCount: "3 Walls (~1.2mm shell)",
          resolution: "0.20mm (Standard)",
          dimensions: "75 × 35 × 20 mm",
          scale: "100%",
          weight: "26g",
          customPrice: 490,
          rushDispatch: false,
          notes: "Cash on delivery order. Deliver to security gate."
        }
      }
    ],
    subtotal: 980,
    discount: 0,
    shipping: 79,
    tax: 190.62,
    totalAmount: 1249.62,
    couponApplied: null,
    paymentMethod: "Cash on Delivery (COD)",
    paymentStatus: "Pending",
    orderStatus: "Pending",
    date: "2026-08-24 09:15",
    trackingNumber: "BLUEDART-8819034"
  },
  {
    id: "ORD-9482",
    customer: {
      name: "Aarav Sharma",
      email: "aarav.robo@iitb.ac.in",
      phone: "+91 98765 43210",
      address: "Hostel 14, IIT Bombay, Powai",
      city: "Mumbai",
      state: "Maharashtra",
      pincode: "400076"
    },
    items: [
      { id: "mot-001", name: "High Torque N20 Micro Metal Gear Motor (6V 600RPM)", price: 249, quantity: 4, sku: "CTX-MOT-N20-600" },
      { id: "drv-001", name: "Cytron MDD10A 10A Dual Channel DC Motor Driver", price: 1699, quantity: 1, sku: "CTX-DRV-CYT10A" },
      { id: "fast-001", name: "M3 Stainless Steel Allen Socket Cap Screws Kit (300 Pcs)", price: 499, quantity: 1, sku: "CTX-FST-M3-300" }
    ],
    subtotal: 3194,
    discount: 319,
    shipping: 0,
    tax: 517.5,
    totalAmount: 3392.5,
    couponApplied: "ROBO10",
    paymentMethod: "UPI (Google Pay)",
    paymentStatus: "Paid",
    orderStatus: "Processing",
    date: "2026-08-24 14:20",
    trackingNumber: "BLUEDART-88219401"
  },
  {
    id: "ORD-9481",
    customer: {
      name: "Priya Sundaram",
      email: "priya.maker@gmail.com",
      phone: "+91 98451 22910",
      address: "Flat 402, Green Glen Layout, Bellandur",
      city: "Bengaluru",
      state: "Karnataka",
      pincode: "560103"
    },
    items: [
      { id: "fil-001", name: "Hyper Speed PLA+ 1.75mm Carbon Grey (1kg)", price: 1199, quantity: 2, sku: "CTX-FIL-PLA-GRY" },
      { id: "soc-001", name: "100mm Heavy-Duty Aluminium Mecanum Wheel Set (4-Pack)", price: 3499, quantity: 1, sku: "CTX-SOC-MEC-100" }
    ],
    subtotal: 5897,
    discount: 884.55,
    shipping: 0,
    tax: 902.24,
    totalAmount: 5914.69,
    couponApplied: "MAKER50",
    paymentMethod: "Credit Card (Visa)",
    paymentStatus: "Paid",
    orderStatus: "Shipped",
    date: "2026-08-23 18:45",
    trackingNumber: "DELHIVERY-99214432"
  },
  {
    id: "ORD-9480",
    customer: {
      name: "Rohan Patel",
      email: "rohan.patel@bvmengineering.ac.in",
      phone: "+91 97123 55432",
      address: "Robotics Club, VV Nagar",
      city: "Anand",
      state: "Gujarat",
      pincode: "388120"
    },
    items: [
      { id: "lfr-001", name: "Creotex High-Speed Pro Line Follower Robot Kit v4.2", price: 3899, quantity: 1, sku: "CTX-LFR-PRO-V4" },
      { id: "rac-001", name: "Creotex Phantom Carbon Fiber 4WD Robo Race Chassis", price: 2299, quantity: 1, sku: "CTX-RAC-CF-4WD" }
    ],
    subtotal: 6198,
    discount: 250,
    shipping: 0,
    tax: 1070.64,
    totalAmount: 7018.64,
    couponApplied: "CREOTEX2026",
    paymentMethod: "UPI (PhonePe)",
    paymentStatus: "Paid",
    orderStatus: "Delivered",
    date: "2026-08-22 11:10",
    trackingNumber: "ECOMEXP-1092384"
  },
  {
    id: "ORD-9479",
    customer: {
      name: "Ananya Deshmukh",
      email: "ananya.d@techlab.org",
      phone: "+91 98220 99881",
      address: "12 Deccan Gymkhana, Prabhat Road",
      city: "Pune",
      state: "Maharashtra",
      pincode: "411004"
    },
    items: [
      { id: "pow-001", name: "Creotex 3S 11.1V 2200mAh 60C High Discharge LiPo Battery", price: 1499, quantity: 2, sku: "CTX-BAT-3S-2200" },
      { id: "brg-001", name: "608ZZ High Speed ABEC-9 Chrome Steel Bearings (10-Pack)", price: 299, quantity: 3, sku: "CTX-BRG-608ZZ-10" }
    ],
    subtotal: 3895,
    discount: 0,
    shipping: 0,
    tax: 701.1,
    totalAmount: 4596.1,
    couponApplied: null,
    paymentMethod: "Net Banking (HDFC)",
    paymentStatus: "Paid",
    orderStatus: "Delivered",
    date: "2026-08-21 09:30",
    trackingNumber: "DTDC-PUN-33921"
  },
  {
    id: "ORD-9478",
    customer: {
      name: "Dr. K. Senthil",
      email: "senthil.k@mitindia.edu",
      phone: "+91 94441 33445",
      address: "Aerospace Dept, MIT Chromepet",
      city: "Chennai",
      state: "Tamil Nadu",
      pincode: "600044"
    },
    items: [
      { id: "mot-003", name: "Emax RS2205 2300KV Brushless DC Motor (CW & CCW Pair)", price: 1399, quantity: 2, sku: "CTX-MOT-BLDC-2205" },
      { id: "drv-003", name: "TMC2209 Ultra-Silent Stepper Motor Driver Module (V1.3)", price: 349, quantity: 4, sku: "CTX-DRV-TMC2209" }
    ],
    subtotal: 4194,
    discount: 419.4,
    shipping: 0,
    tax: 679.43,
    totalAmount: 4454.03,
    couponApplied: "ROBO10",
    paymentMethod: "Cash on Delivery",
    paymentStatus: "Pending",
    orderStatus: "Pending",
    date: "2026-08-20 16:50",
    trackingNumber: null
  }
];

export const INITIAL_CUSTOMERS = [
  {
    id: "CUST-101",
    name: "Aarav Sharma",
    email: "aarav.robo@iitb.ac.in",
    phone: "+91 98765 43210",
    tier: "Maker Pro",
    totalOrders: 6,
    totalSpent: 18450,
    status: "Active",
    joinedDate: "2025-09-15",
    city: "Mumbai"
  },
  {
    id: "CUST-102",
    name: "Priya Sundaram",
    email: "priya.maker@gmail.com",
    phone: "+91 98451 22910",
    tier: "Enterprise Lab",
    totalOrders: 12,
    totalSpent: 54800,
    status: "Active",
    joinedDate: "2025-06-20",
    city: "Bengaluru"
  },
  {
    id: "CUST-103",
    name: "Rohan Patel",
    email: "rohan.patel@bvmengineering.ac.in",
    phone: "+91 97123 55432",
    tier: "Student Maker",
    totalOrders: 3,
    totalSpent: 11200,
    status: "Active",
    joinedDate: "2026-01-10",
    city: "Anand"
  },
  {
    id: "CUST-104",
    name: "Ananya Deshmukh",
    email: "ananya.d@techlab.org",
    phone: "+91 98220 99881",
    tier: "Maker Pro",
    totalOrders: 8,
    totalSpent: 29300,
    status: "Active",
    joinedDate: "2025-11-04",
    city: "Pune"
  },
  {
    id: "CUST-105",
    name: "Dr. K. Senthil",
    email: "senthil.k@mitindia.edu",
    phone: "+91 94441 33445",
    tier: "Enterprise Lab",
    totalOrders: 15,
    totalSpent: 78900,
    status: "Active",
    joinedDate: "2025-04-18",
    city: "Chennai"
  },
  {
    id: "CUST-106",
    name: "Tanmay Bhasin",
    email: "tanmay.b@delhirobo.org",
    phone: "+91 98112 00412",
    tier: "Hobbyist",
    totalOrders: 2,
    totalSpent: 4200,
    status: "Active",
    joinedDate: "2026-02-14",
    city: "Delhi"
  }
];

export const INITIAL_DATASHEETS = [
  {
    id: "DS-001",
    title: "Cytron MDD10A 10A Dual Channel Driver User Manual & Schematic",
    category: "Motor Drivers",
    format: "PDF",
    size: "2.4 MB",
    downloads: 1420,
    sku: "CTX-DRV-CYT10A",
    lastUpdated: "2026-01-15"
  },
  {
    id: "DS-002",
    title: "N20 Micro Metal Gear Motor CAD Model 3D STEP & Torque Curves",
    category: "Motors",
    format: "STEP / PDF",
    size: "4.8 MB",
    downloads: 2890,
    sku: "CTX-MOT-N20-600",
    lastUpdated: "2026-02-01"
  },
  {
    id: "DS-003",
    title: "Creotex High-Speed Pro Line Follower PID Tuning Guide & Firmware",
    category: "Kits & Guides",
    format: "ZIP / C++",
    size: "1.2 MB",
    downloads: 980,
    sku: "CTX-LFR-PRO-V4",
    lastUpdated: "2026-02-18"
  },
  {
    id: "DS-004",
    title: "MPU-6050 6-DOF IMU Sensor Register Map & Arduino Calibration",
    category: "Sensors",
    format: "PDF / INO",
    size: "1.6 MB",
    downloads: 3410,
    sku: "CTX-SEN-MPU6050",
    lastUpdated: "2025-12-10"
  },
  {
    id: "DS-005",
    title: "Phantom Carbon Fiber 4WD Chassis Assembly Manual & CAD Blueprints",
    category: "Chassis & Frame",
    format: "PDF / DXF",
    size: "8.5 MB",
    downloads: 1150,
    sku: "CTX-RAC-CF-4WD",
    lastUpdated: "2026-01-28"
  }
];

export const INITIAL_SETTINGS = {
  storeName: "Creotex 3D Printing & Filament Superstore",
  storeTagline: "3D Filament Spools, 3D Printed Products & Custom Manufacturing Studio",
  contactEmail: "admin@creotex.in",
  supportPhone: "+91 80 4912 8800",
  gstRate: 18,
  freeShippingThreshold: 999,
  standardShippingCost: 79,
  currencySymbol: "₹",
  announcementBanner: "Free Express Shipping on all 3D Filament Spools & Print Orders over ₹999 across India!",
  bannerActive: true,
  maintenanceMode: false
};

// Real users and credentials are stored & verified exclusively on the backend database.
export const INITIAL_USERS = [];


