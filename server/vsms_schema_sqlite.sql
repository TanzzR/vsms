-- SQLite version (NO MySQL errors)

PRAGMA foreign_keys = ON;

-- CUSTOMER
CREATE TABLE CUSTOMER (
CustomerID  INTEGER PRIMARY KEY,
FirstName   TEXT NOT NULL,
LastName    TEXT NOT NULL,
Phone       TEXT NOT NULL UNIQUE,
Email       TEXT UNIQUE,
Address     TEXT,
City        TEXT,
JoinDate    DATE DEFAULT CURRENT_DATE
);

-- VEHICLE
CREATE TABLE VEHICLE (
VehicleID   INTEGER PRIMARY KEY,
RegNumber   TEXT NOT NULL UNIQUE,
Make        TEXT NOT NULL,
Model       TEXT NOT NULL,
Year        INTEGER NOT NULL,
FuelType    TEXT DEFAULT 'Petrol',
EngineCC    INTEGER,
Color       TEXT,
Mileage     INTEGER DEFAULT 0,
CustomerID  INTEGER,
FOREIGN KEY (CustomerID) REFERENCES CUSTOMER(CustomerID)
);

-- MECHANIC
CREATE TABLE MECHANIC (
MechanicID      INTEGER PRIMARY KEY,
Name            TEXT NOT NULL,
Phone           TEXT NOT NULL UNIQUE,
Specialization  TEXT,
ExperienceYrs   INTEGER DEFAULT 0,
HireDate        DATE,
Salary          REAL
);

-- JOB_CARD
CREATE TABLE JOB_CARD (
JobCardID   INTEGER PRIMARY KEY,
VehicleID   INTEGER,
MechanicID  INTEGER,
OpenDate    DATETIME DEFAULT CURRENT_TIMESTAMP,
CloseDate   DATETIME,
Status      TEXT DEFAULT 'Pending',
Complaint   TEXT,
DiagNotes   TEXT,
FOREIGN KEY (VehicleID) REFERENCES VEHICLE(VehicleID),
FOREIGN KEY (MechanicID) REFERENCES MECHANIC(MechanicID)
);

-- SERVICE
CREATE TABLE SERVICE (
ServiceID    INTEGER PRIMARY KEY,
ServiceName  TEXT UNIQUE,
Description  TEXT,
BaseCharge   REAL,
Duration     INTEGER
);

-- JOB_SERVICE
CREATE TABLE JOB_SERVICE (
JSID          INTEGER PRIMARY KEY,
JobCardID     INTEGER,
ServiceID     INTEGER,
ActualCharge  REAL,
ServiceDate   DATE
);

-- SPARE_PART
CREATE TABLE SPARE_PART (
PartID           INTEGER PRIMARY KEY,
PartName         TEXT,
PartNumber       TEXT UNIQUE,
Category         TEXT,
UnitPrice        REAL,
QuantityInStock  INTEGER DEFAULT 0,
ReorderLevel     INTEGER DEFAULT 10
);

-- PARTS_USED
CREATE TABLE PARTS_USED (
PUID          INTEGER PRIMARY KEY,
JobCardID     INTEGER,
PartID        INTEGER,
QuantityUsed  INTEGER,
UnitPrice     REAL
);

-- INVOICE
CREATE TABLE INVOICE (
InvoiceID    INTEGER PRIMARY KEY,
JobCardID    INTEGER UNIQUE,
IssueDate    DATETIME DEFAULT CURRENT_TIMESTAMP,
TotalAmount  REAL,
TaxRate      REAL DEFAULT 18,
TaxAmount    REAL,
Discount     REAL DEFAULT 0,
FinalAmount  REAL,
PayStatus    TEXT DEFAULT 'Pending'
);

-- PAYMENT
CREATE TABLE PAYMENT (
PaymentID      INTEGER PRIMARY KEY,
InvoiceID      INTEGER,
PayDate        DATETIME DEFAULT CURRENT_TIMESTAMP,
AmountPaid     REAL,
PayMode        TEXT,
TransactionRef TEXT
);

-- APPOINTMENT
CREATE TABLE APPOINTMENT (
AppointmentID  INTEGER PRIMARY KEY,
CustomerID     INTEGER,
VehicleID      INTEGER,
PreferredDate  DATE,
TimeSlot       TIME,
Status         TEXT DEFAULT 'Booked',
Notes          TEXT
);

-- SAMPLE DATA (expanded for demo)

-- CUSTOMERS
INSERT INTO CUSTOMER (FirstName,LastName,Phone,Email,City) VALUES
('Rajesh','Kumar','9876543210','[rajesh@gmail.com](mailto:rajesh@gmail.com)','Chennai'),
('Priya','Sharma','9812345678','[priya@gmail.com](mailto:priya@gmail.com)','Coimbatore'),
('Arun','Murugan','9998887776','[arun@yahoo.com](mailto:arun@yahoo.com)','Vellore'),
('Meena','Venkat','9123456789','[meena@gmail.com](mailto:meena@gmail.com)','Madurai'),
('Sunil','Das','9000999888','[sunil@hotmail.com](mailto:sunil@hotmail.com)','Trichy'),
('Kiran','Reddy','9871234567','[kiran@gmail.com](mailto:kiran@gmail.com)','Hyderabad'),
('Anjali','Nair','9811112222','[anjali@gmail.com](mailto:anjali@gmail.com)','Kochi'),
('Rahul','Verma','9765432109','[rahul@gmail.com](mailto:rahul@gmail.com)','Delhi');

-- VEHICLES
INSERT INTO VEHICLE (RegNumber,Make,Model,Year,FuelType,Color,Mileage,CustomerID) VALUES
('TN01AB1234','Maruti','Swift',2021,'Petrol','White',30000,1),
('TN02CD5678','Hyundai','i20',2022,'Petrol','Red',15000,2),
('TN09EF9012','Tata','Nexon',2023,'Diesel','Blue',9000,3),
('TN58GH3456','Honda','City',2020,'Petrol','Grey',55000,1),
('TN63IJ7890','Royal Enfield','Bullet 350',2022,'Petrol','Black',12000,4),
('TN76KL2345','Toyota','Innova',2019,'Diesel','White',80000,5),
('KA05MN4567','Kia','Seltos',2023,'Petrol','Silver',7000,6),
('KL07PQ8910','Suzuki','Access 125',2021,'Petrol','Blue',18000,7);

-- MECHANICS
INSERT INTO MECHANIC (Name,Phone,Specialization,ExperienceYrs,Salary) VALUES
('Suresh Babu','9111222333','Engine',8,32000),
('Karthik Raja','9444555666','Electrical',5,28000),
('Murugan S','9777888999','Body Work',10,36000),
('Dinesh V','9000111222','2-Wheeler Specialist',6,24000);

-- SERVICES
INSERT INTO SERVICE (ServiceName,BaseCharge,Duration) VALUES
('Engine Oil Change',799,45),
('Brake Pad Replacement',2500,90),
('AC Service',3200,120),
('Full Service',5000,180),
('Wheel Alignment',1500,60);

-- SPARE PARTS
INSERT INTO SPARE_PART (PartName,PartNumber,Category,UnitPrice,QuantityInStock,ReorderLevel) VALUES
('Engine Oil','OIL001','Lubricant',650,40,10),
('Oil Filter','FLT001','Filter',220,25,10),
('Brake Pad','BRK001','Brake',1800,15,5),
('Air Filter','FLT002','Filter',380,8,10),
('Battery','BAT001','Electrical',4500,5,3);

-- JOB CARDS
INSERT INTO JOB_CARD (VehicleID,MechanicID,Status,Complaint) VALUES
(1,1,'Completed','Engine oil low'),
(2,2,'In-Progress','AC not cooling'),
(3,3,'Pending','Brake noise'),
(4,1,'Completed','Full service required'),
(5,4,'Pending','Chain noise');

-- JOB SERVICES
INSERT INTO JOB_SERVICE (JobCardID,ServiceID,ActualCharge) VALUES
(1,1,799),
(2,3,3200),
(4,4,5000);

-- INVOICES
INSERT INTO INVOICE (JobCardID,TotalAmount,TaxAmount,FinalAmount,PayStatus) VALUES
(1,799,144,943,'Paid'),
(4,5000,900,5900,'Paid');

-- PAYMENTS
INSERT INTO PAYMENT (InvoiceID,AmountPaid,PayMode) VALUES
(1,943,'UPI'),
(2,5900,'Card');

-- APPOINTMENTS
INSERT INTO APPOINTMENT (CustomerID,VehicleID,PreferredDate,Status) VALUES
(1,1,'2024-12-05','Booked'),
(2,2,'2024-12-06','Confirmed'),
(3,3,'2024-12-07','Booked');


