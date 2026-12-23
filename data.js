// Starter data & templates for PanelShop OS

const DEFAULT_FAT_TEMPLATE = [
  // Mechanical & Enclosure
  { id: 'fat-1', group: '1. Mechanical & Enclosure', text: 'Enclosure dimensions, NEMA rating, and gasket integrity verified', status: 'Pending', note: '' },
  { id: 'fat-2', group: '1. Mechanical & Enclosure', text: 'All cutouts deburred, sealed (NEMA-rated glands/hubs), and FOD-free (vacuumed clean)', status: 'Pending', note: '' },
  { id: 'fat-3', group: '1. Mechanical & Enclosure', text: 'Backpanel securely mounted; door bonded to ground lug with green/yellow jumper', status: 'Pending', note: '' },
  { id: 'fat-4', group: '1. Mechanical & Enclosure', text: 'Component spacing & bend radius comply with UL 508A / manufacturer clearances', status: 'Pending', note: '' },
  // Wiring & Workmanship
  { id: 'fat-5', group: '2. Wiring & Workmanship', text: 'Wire gauge & color codes match schematic and NFPA 79 (Blk AC, Red AC Ctrl, Blu DC, Grn/Yel PE)', status: 'Pending', note: '' },
  { id: 'fat-6', group: '2. Wiring & Workmanship', text: 'All stranded conductors ferruled/crimped; tug-test passed on terminals', status: 'Pending', note: '' },
  { id: 'fat-7', group: '2. Wiring & Workmanship', text: 'All power & control terminal screws torqued to spec and torque-striped', status: 'Pending', note: '' },
  { id: 'fat-8', group: '2. Wiring & Workmanship', text: 'Wire markers and component tags installed at both ends and match drawing', status: 'Pending', note: '' },
  // Electrical & Functional
  { id: 'fat-9', group: '3. Electrical & Functional', text: '100% point-to-point continuity check completed against schematic (redlined)', status: 'Pending', note: '' },
  { id: 'fat-10', group: '3. Electrical & Functional', text: 'Ground continuity (< 0.1 ohm) verified from main PE lug to enclosure, door, and DIN rails', status: 'Pending', note: '' },
  { id: 'fat-11', group: '3. Electrical & Functional', text: 'Hi-Pot / Insulation Resistance test completed (record reading above)', status: 'Pending', note: '' },
  { id: 'fat-12', group: '3. Electrical & Functional', text: 'Power-up verified: incoming AC, 24VDC power supply output, breaker/fuse sizing', status: 'Pending', note: '' },
  { id: 'fat-13', group: '3. Electrical & Functional', text: 'PLC / I/O checkout, HMI screens, and E-Stop / safety interlocks functionally tested', status: 'Pending', note: '' },
  // Documentation & Ship Prep
  { id: 'fat-14', group: '4. Documentation & Ship Prep', text: 'Panel nameplate engraved & affixed (Serial #, Voltage, Phase, FLA, SCCR, Enclosure Type)', status: 'Pending', note: '' },
  { id: 'fat-15', group: '4. Documentation & Ship Prep', text: 'Main disconnect labeled per NFPA 79 (2024) ("Machine Supply Circuit" / LOTO) & SPD verified on safety circuits', status: 'Pending', note: '' },
  { id: 'fat-16', group: '4. Documentation & Ship Prep', text: 'OT/Network Cybersecurity verified per NFPA 79 § 4.10 (default passwords changed, unused Ethernet ports disabled/capped)', status: 'Pending', note: '' },
  { id: 'fat-17', group: '4. Documentation & Ship Prep', text: 'As-built schematics, BOM/traceability log, and Certificate of Conformance packed', status: 'Pending', note: '' }
];

const INITIAL_DATA = {
  settings: {
    shopName: 'Celestial Group LLC',
    address: '[Street Address, City, State, ZIP]',
    phone: '[(000) 555-0100]',
    email: 'quotes@celestialgroupllc.com',
    website: 'www.celestialgroupllc.com',
    ulFile: 'UL 508A In Progress (Third-Party Field Eval Available)',
    rateDesign: 110,
    ratePlc: 125,
    rateFab: 85,
    rateWire: 85,
    rateQa: 95,
    defaultMarkup: 25,
    defaultConsumables: 10,
    quoteValidDays: 30,
    terms:
      '1. Payment Terms: 50% deposit upon PO receipt to release long-lead materials; 50% Net 30 upon FAT completion and shipment.\n' +
      '2. Lead times are estimates based on current distributor stock and begin after receipt of PO, deposit, and approved schematics.\n' +
      '3. Changes to schematics or BOM after release will be quoted via formal Change Order.\n' +
      '4. Pricing excludes applicable sales tax and freight unless itemized. Warranty: 1 year workmanship; component warranties per OEM.'
  },

  parts: [
    { id: 'p-1', partNum: 'CSD242410SS', mfr: 'nVent Hoffman', category: 'Enclosure', desc: '24x24x10" 304 Stainless Steel Wall-Mount Enclosure, NEMA 4X', ulStatus: 'UL Listed', vendor: 'Rexel / Graybar', cost: 685.00 },
    { id: 'p-2', partNum: 'CP2424', mfr: 'nVent Hoffman', category: 'Enclosure', desc: '24x24" Painted Steel Subpanel for CSD Enclosure', ulStatus: 'UL Listed', vendor: 'Rexel / Graybar', cost: 62.00 },
    { id: 'p-3', partNum: '2904601', mfr: 'Phoenix Contact', category: 'Power Supply', desc: 'QUINT4-PS/1AC/24DC/10 — 24VDC 10A Industrial Power Supply', ulStatus: 'UL Listed', vendor: 'DigiKey', cost: 248.50 },
    { id: 'p-4', partNum: '5069-L306ER', mfr: 'Allen-Bradley', category: 'PLC / Controller', desc: 'CompactLogix 5380 Controller, 0.6MB Memory, Dual Ethernet', ulStatus: 'UL Listed', vendor: 'Rockwell Dist.', cost: 1640.00 },
    { id: 'p-5', partNum: '2080-LC50-24QBB', mfr: 'Allen-Bradley', category: 'PLC / Controller', desc: 'Micro850 24-pt 24VDC PLC Controller w/ Ethernet', ulStatus: 'UL Listed', vendor: 'Rockwell Dist.', cost: 415.00 },
    { id: 'p-6', partNum: 'WMZT1D10', mfr: 'AutomationDirect', category: 'Circuit Protection', desc: '10A 1-Pole UL 489 Supplementary/Branch Circuit Breaker, D-Curve', ulStatus: 'UL Listed', vendor: 'AutomationDirect', cost: 24.50 },
    { id: 'p-7', partNum: '3209510', mfr: 'Phoenix Contact', category: 'Terminal Blocks', desc: 'PT 2.5 Push-In Feed-Through Terminal Block, Gray (12–26 AWG)', ulStatus: 'UL Recognized', vendor: 'DigiKey', cost: 1.15 },
    { id: 'p-8', partNum: '2900306', mfr: 'Phoenix Contact', category: 'Relays / Contactors', desc: 'PLC-RPT-24DC/21 — 24VDC Slim Interface Relay w/ Socket', ulStatus: 'UL Listed', vendor: 'Mouser', cost: 14.80 },
    { id: 'p-9', partNum: 'G2X2LG6', mfr: 'Panduit', category: 'Wire & Duct', desc: '2x2" Wide Slot PVC Wiring Duct, Light Gray (6 ft Stick)', ulStatus: 'UL Recognized', vendor: 'Grainger', cost: 28.00 },
    { id: 'p-10', partNum: '800F-1YM', mfr: 'Allen-Bradley', category: 'HMI / Operator', desc: '22mm Illuminated E-Stop Pushbutton, Twist-to-Release, NEMA 4X', ulStatus: 'UL Listed', vendor: 'Rockwell Dist.', cost: 74.00 }
  ],

  quotes: [
    {
      id: 'q-1001',
      number: 'Q-2026-001',
      status: 'Approved',
      customer: 'Orbital Launch Systems (Test Ops)',
      contact: 'M. Vance — mvance@orbitallaunch.example',
      project: 'Cryo Valve Skid GSE Control Panel (Build-to-Print)',
      scope: 'Build-to-Print',
      leadTime: '4 weeks ARO',
      nema: 'NEMA 4X',
      voltage: '120VAC / 24VDC, 1Ph',
      hrsDesign: 4,
      hrsPlc: 0,
      hrsFab: 6,
      hrsWire: 18,
      hrsQa: 4,
      consumablesPct: 10,
      otherFees: 175,
      qty: 1,
      notes: 'Customer supplies finalized schematic rev B. 304SS NEMA 4X enclosure for outdoor pad use. Full lot/serial traceability pack and FAT report included.',
      bom: [
        { partNum: 'CSD242410SS', mfr: 'nVent Hoffman', desc: '24x24x10" 304SS Wall-Mount Enclosure, NEMA 4X', ulStatus: 'UL Listed', qty: 1, unitCost: 685.00, markup: 25 },
        { partNum: 'CP2424', mfr: 'nVent Hoffman', desc: '24x24" Painted Steel Subpanel', ulStatus: 'UL Listed', qty: 1, unitCost: 62.00, markup: 25 },
        { partNum: '2904601', mfr: 'Phoenix Contact', desc: 'QUINT4 24VDC 10A Power Supply', ulStatus: 'UL Listed', qty: 2, unitCost: 248.50, markup: 25 },
        { partNum: 'WMZT1D10', mfr: 'AutomationDirect', desc: '10A 1-Pole UL 489 Circuit Breaker', ulStatus: 'UL Listed', qty: 4, unitCost: 24.50, markup: 30 },
        { partNum: '2900306', mfr: 'Phoenix Contact', desc: '24VDC Slim Interface Relay w/ Socket', ulStatus: 'UL Listed', qty: 16, unitCost: 14.80, markup: 30 },
        { partNum: '3209510', mfr: 'Phoenix Contact', desc: 'PT 2.5 Push-In Terminal Block', ulStatus: 'UL Recognized', qty: 60, unitCost: 1.15, markup: 35 },
        { partNum: '800F-1YM', mfr: 'Allen-Bradley', desc: '22mm E-Stop Pushbutton, NEMA 4X', ulStatus: 'UL Listed', qty: 1, unitCost: 74.00, markup: 25 }
      ]
    },
    {
      id: 'q-1002',
      number: 'Q-2026-002',
      status: 'Sent',
      customer: 'Brevard Precision Manufacturing',
      contact: 'D. Kowalski — dkowalski@brevardmfg.example',
      project: 'Coolant Filtration PLC Control Panel (Full-Service)',
      scope: 'Full-Service',
      leadTime: '5–6 weeks ARO',
      nema: 'NEMA 12',
      voltage: '480VAC 3Ph / 24VDC',
      hrsDesign: 12,
      hrsPlc: 16,
      hrsFab: 5,
      hrsWire: 14,
      hrsQa: 4,
      consumablesPct: 10,
      otherFees: 120,
      qty: 1,
      notes: 'Includes AutoCAD Electrical schematic package, Micro850 PLC logic development, panel build, and shop FAT.',
      bom: [
        { partNum: '2080-LC50-24QBB', mfr: 'Allen-Bradley', desc: 'Micro850 24-pt 24VDC PLC Controller', ulStatus: 'UL Listed', qty: 1, unitCost: 415.00, markup: 25 },
        { partNum: '2904601', mfr: 'Phoenix Contact', desc: 'QUINT4 24VDC 10A Power Supply', ulStatus: 'UL Listed', qty: 1, unitCost: 248.50, markup: 25 },
        { partNum: 'WMZT1D10', mfr: 'AutomationDirect', desc: '10A 1-Pole UL 489 Circuit Breaker', ulStatus: 'UL Listed', qty: 3, unitCost: 24.50, markup: 25 },
        { partNum: '3209510', mfr: 'Phoenix Contact', desc: 'PT 2.5 Push-In Terminal Block', ulStatus: 'UL Recognized', qty: 40, unitCost: 1.15, markup: 30 }
      ]
    }
  ],

  jobs: [
    {
      id: 'j-1001',
      jobNumber: 'JOB-2026-001',
      serial: 'AIC-26001',
      stage: 'Fab & Wiring',
      customer: 'Orbital Launch Systems (Test Ops)',
      po: 'PO-OLS-88412',
      dueDate: '2026-12-12',
      project: 'Cryo Valve Skid GSE Control Panel (Build-to-Print)',
      scope: 'Build-to-Print',
      nema: 'NEMA 4X',
      voltage: '120VAC / 24VDC, 1Ph, 60Hz',
      sccr: '5kA RMS Sym @ 120VAC',
      fla: '8.5 A',
      drawingRev: 'DWG-CRYO-402 Rev B',
      tech: 'Founder / Lead Tech',
      value: 5625.00,
      notes: 'Strict FOD-free assembly required. Torque-stripe all power & relay terminals. Include CoC and component lot numbers in ship pack.',
      parts: [
        { partNum: 'CSD242410SS', mfr: 'nVent Hoffman', desc: '24x24x10" 304SS Wall-Mount Enclosure, NEMA 4X', qty: 1, status: 'Installed', vendorPo: 'Rexel #4410', lotSerial: 'HOF-26-99104' },
        { partNum: '2904601', mfr: 'Phoenix Contact', desc: 'QUINT4 24VDC 10A Power Supply', qty: 2, status: 'Installed', vendorPo: 'DigiKey #98211', lotSerial: 'SN-202608-441 / 442' },
        { partNum: 'WMZT1D10', mfr: 'AutomationDirect', desc: '10A 1-Pole UL 489 Circuit Breaker', qty: 4, status: 'Received', vendorPo: 'AD #77219', lotSerial: 'LOT-26C04' },
        { partNum: '2900306', mfr: 'Phoenix Contact', desc: '24VDC Slim Interface Relay w/ Socket', qty: 16, status: 'Received', vendorPo: 'Mouser #55102', lotSerial: 'LOT-PX2611' },
        { partNum: '800F-1YM', mfr: 'Allen-Bradley', desc: '22mm E-Stop Pushbutton, NEMA 4X', qty: 1, status: 'Ordered', vendorPo: 'Rockwell #1182', lotSerial: '' }
      ],
      fat: {
        inspector: '',
        date: '',
        hipot: '',
        items: DEFAULT_FAT_TEMPLATE.map((item, idx) => ({
          ...item,
          status: idx < 4 ? 'Pass' : 'Pending'
        }))
      },
      wires: [
        { wireNum: 'L1-101', circuit: 'AC Power (Line)', color: 'Black', awg: '12 AWG', from: 'TB1:1', to: 'CB1:LINE', checked: true },
        { wireNum: 'N-102', circuit: 'AC Neutral', color: 'White', awg: '12 AWG', from: 'TB1:2', to: 'PS1:N', checked: true },
        { wireNum: 'PE-100', circuit: 'Ground (PE)', color: 'Green/Yellow', awg: '12 AWG', from: 'PE-LUG', to: 'DOOR-GND', checked: true },
        { wireNum: '24V-201', circuit: 'DC Control (+24V)', color: 'Blue', awg: '16 AWG', from: 'PS1:+', to: 'CB3:LINE', checked: false },
        { wireNum: '0V-202', circuit: 'DC Common (0V)', color: 'White/Blue', awg: '16 AWG', from: 'PS1:-', to: 'TB2:COM', checked: false }
      ]
    }
  ],

  ulChecklist: [
    { id: 'ul-1', done: true, title: 'Establish Business Entity, Commercial Shop Address & General Liability Insurance', note: 'UL inspects the physical manufacturing address where panels are built.' },
    { id: 'ul-2', done: false, title: 'Purchase UL 508A Standard & Study for MTR Exam', note: 'Designate a Manufacturer’s Technical Representative (MTR) — usually the founder/lead builder.' },
    { id: 'ul-3', done: false, title: 'Pass the UL 508A MTR Certification Exam', note: 'Required before UL grants panel shop listing privileges.' },
    { id: 'ul-4', done: false, title: 'Acquire Calibrated Shop Test Equipment', note: 'Calibrated digital multimeter, calibrated torque screwdriver, hi-pot/dielectric tester (if applicable), and ferrule crimp pull-tester.' },
    { id: 'ul-5', done: false, title: 'Set Up Component Traceability & UL File Verification Process', note: 'Verify UL Listed vs. UL Recognized (Conditions of Acceptability) for every BOM item; keep supplier invoices.' },
    { id: 'ul-6', done: false, title: 'Apply to UL Solutions for Industrial Control Panel Shop Program (NITW)', note: 'Includes initial setup fee, annual surveillance fee, and UL label ordering account.' },
    { id: 'ul-7', done: false, title: 'Pass Initial UL Field Representative Shop Audit', note: 'UL inspector reviews your first qualifying panel, schematic, SCCR calculation, and test logs.' },
    { id: 'ul-8', done: false, title: 'Establish SCCR Calculation & Nameplate Engraving Workflow', note: 'Every UL 508A panel requires an SCCR calculation per Supplement SB and a permanent nameplate.' }
  ],

  aeroChecklist: [
    { id: 'ae-1', done: false, title: 'Create 1-Page Aerospace/Industrial Capability Statement', note: 'Required by SpaceX/defense buyers: list NAICS codes, NEMA capabilities, CAD tools, and QA process.' },
    { id: 'ae-2', done: false, title: 'Register for UEI & CAGE Code (SAM.gov)', note: 'Free registration; often requested by aerospace and defense prime contractors during vendor onboarding.' },
    { id: 'ae-3', done: false, title: 'Assess ITAR / EAR Compliance Requirements', note: 'Spaceflight ground support drawings may be ITAR-controlled — ensure US-person access and secure file storage.' },
    { id: 'ae-4', done: false, title: 'Implement FOD (Foreign Object Debris) & ESD Control Practices', note: 'Vacuum panels thoroughly, cap unused ports, use ESD wrist straps when handling PLCs/electronics.' },
    { id: 'ae-5', done: false, title: 'Standardize Certificate of Conformance (CoC) & Lot Traceability Pack', note: 'Built right into PanelShop OS — attach CoC, FAT report, and BOM lot numbers to every shipment.' },
    { id: 'ae-6', done: false, title: 'Line Up Third-Party Field Evaluation Option (Pre-UL 508A)', note: 'Before your own UL 508A license is active, you can partner with a UL-listed shop or NRTL field evaluator for urgent UL jobs.' }
  ]
};

const NFPA_CIRCUIT_MAP = {
  'AC Power (Line)': { color: 'Black', awg: '12 AWG' },
  'AC Control (120VAC)': { color: 'Red', awg: '16 AWG' },
  'AC Neutral': { color: 'White', awg: '12 AWG' },
  'DC Control (+24V)': { color: 'Blue', awg: '16 AWG' },
  'DC Common (0V)': { color: 'White/Blue', awg: '16 AWG' },
  'External Interlock': { color: 'Yellow', awg: '16 AWG' },
  'Ground (PE)': { color: 'Green/Yellow', awg: '12 AWG' }
};

const QUOTE_STARTER_KITS = {
  gse: {
    project: 'Aerospace GSE / Test Stand Control Panel (NEMA 4X)',
    scope: 'Build-to-Print',
    leadTime: '4 weeks ARO',
    nema: 'NEMA 4X',
    voltage: '120VAC / 24VDC, 1Ph',
    hrsDesign: 4, hrsPlc: 0, hrsFab: 6, hrsWire: 16, hrsQa: 4,
    consumablesPct: 12, otherFees: 175,
    notes: '304SS NEMA 4X enclosure for outdoor/test-stand use. Includes FOD-free assembly, torque-striped power terminals, lot traceability pack, CoC, and 100% FAT report.',
    bom: [
      { partNum: 'CSD242410SS', mfr: 'nVent Hoffman', desc: '24x24x10" 304SS Wall-Mount Enclosure, NEMA 4X', ulStatus: 'UL Listed', qty: 1, unitCost: 685.00, markup: 25 },
      { partNum: 'CP2424', mfr: 'nVent Hoffman', desc: '24x24" Painted Steel Subpanel', ulStatus: 'UL Listed', qty: 1, unitCost: 62.00, markup: 25 },
      { partNum: '2904601', mfr: 'Phoenix Contact', desc: 'QUINT4 24VDC 10A Power Supply', ulStatus: 'UL Listed', qty: 2, unitCost: 248.50, markup: 25 },
      { partNum: 'WMZT1D10', mfr: 'AutomationDirect', desc: '10A 1-Pole UL 489 Circuit Breaker', ulStatus: 'UL Listed', qty: 4, unitCost: 24.50, markup: 30 },
      { partNum: '2900306', mfr: 'Phoenix Contact', desc: '24VDC Slim Interface Relay w/ Socket', ulStatus: 'UL Listed', qty: 12, unitCost: 14.80, markup: 30 },
      { partNum: '3209510', mfr: 'Phoenix Contact', desc: 'PT 2.5 Push-In Terminal Block', ulStatus: 'UL Recognized', qty: 50, unitCost: 1.15, markup: 35 },
      { partNum: '800F-1YM', mfr: 'Allen-Bradley', desc: '22mm Illuminated E-Stop Pushbutton, NEMA 4X', ulStatus: 'UL Listed', qty: 1, unitCost: 74.00, markup: 25 }
    ]
  },
  plc: {
    project: 'Industrial PLC Automation Control Panel (NEMA 12)',
    scope: 'Full-Service',
    leadTime: '5–6 weeks ARO',
    nema: 'NEMA 12',
    voltage: '120VAC / 24VDC, 1Ph',
    hrsDesign: 12, hrsPlc: 16, hrsFab: 5, hrsWire: 14, hrsQa: 4,
    consumablesPct: 10, otherFees: 125,
    notes: 'Full-service electrical schematic design, PLC/HMI logic, UL 508A-style assembly, and 100% I/O Factory Acceptance Testing.',
    bom: [
      { partNum: 'CSD242410', mfr: 'nVent Hoffman', desc: '24x24x10" Painted Steel Wall-Mount Enclosure, NEMA 12', ulStatus: 'UL Listed', qty: 1, unitCost: 345.00, markup: 25 },
      { partNum: 'CP2424', mfr: 'nVent Hoffman', desc: '24x24" Painted Steel Subpanel', ulStatus: 'UL Listed', qty: 1, unitCost: 62.00, markup: 25 },
      { partNum: '5069-L306ER', mfr: 'Allen-Bradley', desc: 'CompactLogix 5380 Controller, Dual Ethernet', ulStatus: 'UL Listed', qty: 1, unitCost: 1640.00, markup: 20 },
      { partNum: '2904601', mfr: 'Phoenix Contact', desc: 'QUINT4 24VDC 10A Power Supply', ulStatus: 'UL Listed', qty: 1, unitCost: 248.50, markup: 25 },
      { partNum: 'WMZT1D10', mfr: 'AutomationDirect', desc: '10A 1-Pole UL 489 Circuit Breaker', ulStatus: 'UL Listed', qty: 4, unitCost: 24.50, markup: 30 },
      { partNum: '3209510', mfr: 'Phoenix Contact', desc: 'PT 2.5 Push-In Terminal Block', ulStatus: 'UL Recognized', qty: 60, unitCost: 1.15, markup: 35 }
    ]
  },
  vfd: {
    project: '480VAC 3-Phase Motor / VFD Control Panel',
    scope: 'Build-to-Print',
    leadTime: '4–5 weeks ARO',
    nema: 'NEMA 12',
    voltage: '480VAC 3Ph / 120VAC / 24VDC',
    hrsDesign: 6, hrsPlc: 4, hrsFab: 6, hrsWire: 14, hrsQa: 4,
    consumablesPct: 10, otherFees: 150,
    notes: 'Includes through-door rotary disconnect, UL 1953 power distribution block, filtered fan/exhaust for VFD thermal load, and full FAT.',
    bom: [
      { partNum: 'CSD302412', mfr: 'nVent Hoffman', desc: '30x24x12" Painted Steel Enclosure, NEMA 12', ulStatus: 'UL Listed', qty: 1, unitCost: 425.00, markup: 25 },
      { partNum: '25B-D010N104', mfr: 'Allen-Bradley', desc: 'PowerFlex 525 VFD, 480V 3Ph, 5HP (10.5A)', ulStatus: 'UL Listed', qty: 1, unitCost: 790.00, markup: 22 },
      { partNum: '194R-NJ030P3', mfr: 'Allen-Bradley', desc: '30A 3-Pole Fusible Disconnect Switch w/ Handle', ulStatus: 'UL Listed', qty: 1, unitCost: 265.00, markup: 25 },
      { partNum: '1492-PD3141', mfr: 'Allen-Bradley', desc: 'UL 1953 Power Distribution Block, 3-Pole', ulStatus: 'UL Listed', qty: 1, unitCost: 58.00, markup: 30 },
      { partNum: '2904601', mfr: 'Phoenix Contact', desc: '24VDC 10A Control Power Supply', ulStatus: 'UL Listed', qty: 1, unitCost: 248.50, markup: 25 },
      { partNum: 'SF0916002', mfr: 'nVent Hoffman', desc: 'Filtered Cooling Fan & Exhaust Grille Kit (NEMA 12)', ulStatus: 'UL Recognized', qty: 1, unitCost: 195.00, markup: 25 }
    ]
  }
};
