/* Retail Database Lab | SQL Server 2014+ | run only in a disposable database */
SET NOCOUNT ON;
GO
IF OBJECT_ID('dbo.StockAudit','U') IS NOT NULL DROP TABLE dbo.StockAudit;
IF OBJECT_ID('dbo.OrderItems','U') IS NOT NULL DROP TABLE dbo.OrderItems;
IF OBJECT_ID('dbo.Orders','U') IS NOT NULL DROP TABLE dbo.Orders;
IF OBJECT_ID('dbo.Products','U') IS NOT NULL DROP TABLE dbo.Products;
IF OBJECT_ID('dbo.Customers','U') IS NOT NULL DROP TABLE dbo.Customers;
GO
CREATE TABLE dbo.Customers (
 CustomerID INT IDENTITY PRIMARY KEY,
 FullName NVARCHAR(100) NOT NULL,
 Email NVARCHAR(255) NOT NULL UNIQUE,
 CreatedAt DATETIME2(0) NOT NULL DEFAULT SYSDATETIME()
);
CREATE TABLE dbo.Products (
 ProductID INT IDENTITY PRIMARY KEY,
 ProductName NVARCHAR(120) NOT NULL,
 UnitPrice DECIMAL(10,2) NOT NULL CHECK(UnitPrice >= 0),
 StockQuantity INT NOT NULL CHECK(StockQuantity >= 0)
);
CREATE TABLE dbo.Orders (
 OrderID INT IDENTITY PRIMARY KEY,
 CustomerID INT NOT NULL REFERENCES dbo.Customers(CustomerID),
 OrderDate DATETIME2(0) NOT NULL DEFAULT SYSDATETIME(),
 Status NVARCHAR(20) NOT NULL DEFAULT 'Pending'
   CHECK(Status IN ('Pending','Paid','Cancelled'))
);
CREATE TABLE dbo.OrderItems (
 OrderItemID INT IDENTITY PRIMARY KEY,
 OrderID INT NOT NULL REFERENCES dbo.Orders(OrderID),
 ProductID INT NOT NULL REFERENCES dbo.Products(ProductID),
 Quantity INT NOT NULL CHECK(Quantity > 0),
 UnitPrice DECIMAL(10,2) NOT NULL CHECK(UnitPrice >= 0)
);
CREATE TABLE dbo.StockAudit (
 AuditID INT IDENTITY PRIMARY KEY,
 ProductID INT NOT NULL,
 OldQuantity INT NOT NULL,
 NewQuantity INT NOT NULL,
 ChangedAt DATETIME2(0) NOT NULL DEFAULT SYSDATETIME()
);
GO
CREATE NONCLUSTERED INDEX IX_Orders_Customer_Date
ON dbo.Orders(CustomerID,OrderDate DESC) INCLUDE(Status);
CREATE NONCLUSTERED INDEX IX_OrderItems_Product
ON dbo.OrderItems(ProductID) INCLUDE(OrderID,Quantity,UnitPrice);
GO
INSERT dbo.Customers(FullName,Email) VALUES
(N'Ali Khan',N'ali@example.test'),(N'Sara Ahmed',N'sara@example.test'),
(N'Usman Malik',N'usman@example.test');
INSERT dbo.Products(ProductName,UnitPrice,StockQuantity) VALUES
(N'Keyboard',4500,20),(N'Mouse',1800,35),(N'Monitor',32000,8);
INSERT dbo.Orders(CustomerID,OrderDate,Status) VALUES
(1,DATEADD(DAY,-5,SYSDATETIME()),'Paid'),
(2,DATEADD(DAY,-2,SYSDATETIME()),'Pending'),(1,SYSDATETIME(),'Paid');
INSERT dbo.OrderItems(OrderID,ProductID,Quantity,UnitPrice) VALUES
(1,1,1,4500),(1,2,2,1800),(2,3,1,32000),(3,2,1,1800);
GO
/* Detail query and aggregate report */
SELECT o.OrderID,c.FullName,o.OrderDate,p.ProductName,oi.Quantity,
       oi.UnitPrice,oi.Quantity*oi.UnitPrice AS LineTotal
FROM dbo.Orders o
JOIN dbo.Customers c ON c.CustomerID=o.CustomerID
JOIN dbo.OrderItems oi ON oi.OrderID=o.OrderID
JOIN dbo.Products p ON p.ProductID=oi.ProductID
ORDER BY o.OrderDate DESC;

SELECT o.OrderID,c.FullName,SUM(oi.Quantity*oi.UnitPrice) AS OrderTotal
FROM dbo.Orders o
JOIN dbo.Customers c ON c.CustomerID=o.CustomerID
JOIN dbo.OrderItems oi ON oi.OrderID=o.OrderID
GROUP BY o.OrderID,c.FullName
ORDER BY OrderTotal DESC;
GO
CREATE PROCEDURE dbo.GetCustomerOrders
 @CustomerID INT,@StartDate DATE,@EndDate DATE
AS
BEGIN
 SET NOCOUNT ON;
 IF @CustomerID IS NULL OR @StartDate IS NULL OR @EndDate IS NULL
 BEGIN RAISERROR('Customer and date parameters are required.',16,1); RETURN; END;
 IF @EndDate < @StartDate
 BEGIN RAISERROR('End date must not be before start date.',16,1); RETURN; END;

 SELECT o.OrderID,o.OrderDate,o.Status,
        SUM(oi.Quantity*oi.UnitPrice) AS OrderTotal
 FROM dbo.Orders o
 LEFT JOIN dbo.OrderItems oi ON oi.OrderID=o.OrderID
 WHERE o.CustomerID=@CustomerID
   AND o.OrderDate >= @StartDate
   AND o.OrderDate < DATEADD(DAY,1,@EndDate)
 GROUP BY o.OrderID,o.OrderDate,o.Status
 ORDER BY o.OrderDate DESC;
END;
GO
/* Set-based trigger handles every row in a multi-row update. */
CREATE TRIGGER dbo.trg_Products_StockAudit
ON dbo.Products AFTER UPDATE
AS
BEGIN
 SET NOCOUNT ON;
 INSERT dbo.StockAudit(ProductID,OldQuantity,NewQuantity)
 SELECT i.ProductID,d.StockQuantity,i.StockQuantity
 FROM inserted i JOIN deleted d ON d.ProductID=i.ProductID
 WHERE i.StockQuantity<>d.StockQuantity;
END;
GO
/* Validated transaction example. */
DECLARE @ProductID INT=1,@OrderID INT=1,@Quantity INT=2,@Available INT;
BEGIN TRY
 BEGIN TRANSACTION;
 IF @Quantity<=0 THROW 50001,'Quantity must be positive.',1;
 SELECT @Available=StockQuantity
 FROM dbo.Products WITH(UPDLOCK,HOLDLOCK)
 WHERE ProductID=@ProductID;
 IF @Available IS NULL THROW 50002,'Product not found.',1;
 IF @Available<@Quantity THROW 50003,'Insufficient stock.',1;
 INSERT dbo.OrderItems(OrderID,ProductID,Quantity,UnitPrice)
 SELECT @OrderID,ProductID,@Quantity,UnitPrice
 FROM dbo.Products WHERE ProductID=@ProductID;
 UPDATE dbo.Products SET StockQuantity=StockQuantity-@Quantity
 WHERE ProductID=@ProductID;
 COMMIT TRANSACTION;
END TRY
BEGIN CATCH
 IF XACT_STATE()<>0 ROLLBACK TRANSACTION;
 PRINT ERROR_MESSAGE();
END CATCH;
GO
SELECT * FROM dbo.StockAudit ORDER BY AuditID DESC;
GO
