import ExcelJS from "exceljs";
import jsPDF from "jspdf";
import "jspdf-autotable";
import autoTable from "jspdf-autotable";

/**
 * Exports data to an Excel file using exceljs
 */
export const exportToExcel = async (
  data: Record<string, unknown>[],
  filename: string,
  sheetName: string = "Data",
) => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet(sheetName);

  if (data.length > 0) {
    // Extract headers from the first object
    const columns = Object.keys(data[0]).map((key) => ({
      header: key.charAt(0).toUpperCase() + key.slice(1),
      key: key,
      width: 20,
    }));

    worksheet.columns = columns;

    // Add rows
    worksheet.addRows(data);

    // Style the header row
    worksheet.getRow(1).font = { bold: true };
    // Apply alignment based on data type
    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return; // Skip header row

      row.eachCell((cell) => {
        const value = cell.value;

        // Determine if the value is a number
        const isNumber =
          typeof value === "number" ||
          (typeof value === "string" && !isNaN(Number(value)) && value.trim() !== "");

        cell.alignment = {
          horizontal: isNumber ? "right" : "left",
          vertical: "middle",
        };
      });
    });
  }

  // Generate buffer and trigger download
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });

  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${filename}.xlsx`;
  anchor.click();
  window.URL.revokeObjectURL(url);
};

/**
 * Since jsPDF is removed from your package.json,
 * this function now also exports to Excel as a fallback,
 * or can be repurposed for CSV.
 */
export const exportDataFormatted = async (
  columns: string[],
  rows: (string | number)[][],
  filename: string,
  title: string,
) => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("Report");

  // Add Title Row
  const titleRow = worksheet.addRow([title]);
  titleRow.font = { size: 16, bold: true };
  worksheet.mergeCells("A1:E1");

  // Add Generation Date
  worksheet.addRow([`Generated: ${new Date().toLocaleDateString()}`]);
  worksheet.addRow([]); // Empty spacer row

  // Add Table Headers
  const headerRow = worksheet.addRow(columns);
  headerRow.eachCell((cell) => {
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF294172" }, // Matching your previous PDF blue
    };
    cell.font = { color: { argb: "FFFFFFFF" }, bold: true };
  });

  // Add Data Rows
  worksheet.addRows(rows);

  // Generate and Download
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename}.xlsx`;
  a.click();
  window.URL.revokeObjectURL(url);
};

// Extend jsPDF type
declare module "jspdf" {
  interface jsPDF {
    autoTable: (options: unknown) => jsPDF;
  }
}

export const exportToPDF = (
  columns: string[],
  rows: (string | number)[][],
  filename: string,
  title: string,
) => {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });

  // Title
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text(title, 14, 15);

  // Date
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 22);

  // Table
  autoTable(doc, {
    head: [columns],
    body: rows,
    startY: 28,
    theme: "grid",
    styles: {
      fontSize: 6,
      cellPadding: 1.5,
      overflow: "linebreak",
      cellWidth: "wrap",
    },
    headStyles: {
      fillColor: [41, 65, 114],
      textColor: 255,
      fontStyle: "bold",
      fontSize: 6,
    },
    alternateRowStyles: {
      fillColor: [245, 247, 250],
    },
  });

  doc.save(`${filename}.pdf`);
};
