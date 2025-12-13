
export const getCycleDates = (closingDay: number, dueDay: number, referenceDate: Date = new Date()) => {
    const currentYear = referenceDate.getFullYear();
    const currentMonth = referenceDate.getMonth();
    const currentDay = referenceDate.getDate();

    // Determine the "Virtual" closing date for the current month
    let closingDateCurrentMonth = new Date(currentYear, currentMonth, closingDay);
    
    // If closing day is invalid (e.g., 31st in Feb), JS auto-adjusts, but let's be safe usually
    // For simplicity, we trust JS Date auto-correction (e.g. Feb 31 -> Mar 3 or 2)
    
    let cycleClosingDate: Date;
    let cycleDueDate: Date;
    let prevCycleClosingDate: Date;

    // Logic: 
    // If today < closingDay, we are in the cycle that closes THIS month.
    // If today >= closingDay, we are in the cycle that closes NEXT month.
    
    // HOWEVER, for "Open Invoice" calculation:
    // We want the closing date that separates "Open" from "Closed".
    // That acts as the boundary.
    
    if (currentDay < closingDay) {
        // We are BEFORE closing. The last closing was LAST month.
        // The current open invoice started after LAST month's closing.
        // It will close THIS month.
        prevCycleClosingDate = new Date(currentYear, currentMonth - 1, closingDay);
        cycleClosingDate = new Date(currentYear, currentMonth, closingDay);
        
        // The Due Date associated with the cycle closing THIS month usually falls in THIS month or NEXT month depending on gap.
        // Usually Due Day > Closing Day.
        if (dueDay > closingDay) {
            cycleDueDate = new Date(currentYear, currentMonth, dueDay);
        } else {
            // If Due Day is smaller (e.g. Close 25, Due 5), it's next month
            cycleDueDate = new Date(currentYear, currentMonth + 1, dueDay);
        }
    } else {
        // We are AFTER closing. The last closing was THIS month.
        // The current open invoice started after THIS month's closing.
        // It will close NEXT month.
        prevCycleClosingDate = new Date(currentYear, currentMonth, closingDay);
        cycleClosingDate = new Date(currentYear, currentMonth + 1, closingDay);

        if (dueDay > closingDay) {
            cycleDueDate = new Date(currentYear, currentMonth + 1, dueDay);
        } else {
            cycleDueDate = new Date(currentYear, currentMonth + 2, dueDay);
        }
    }

    // Set times to boundary
    prevCycleClosingDate.setHours(23, 59, 59, 999);
    cycleClosingDate.setHours(23, 59, 59, 999);
    cycleDueDate.setHours(12, 0, 0, 0); // Noon to avoid timezone shifts

    return {
        prevCycleClosingDate, // The boundary where the current OPEN invoice started
        cycleClosingDate,     // When the current OPEN invoice ends
        cycleDueDate          // When the bill for the current OPEN invoice is paid
    };
};

export const getInvoiceStatus = (closingDay: number, referenceDate: Date = new Date()) => {
    const today = referenceDate.getDate();
    if (today === closingDay) return 'CLOSING_TODAY';
    if (today > closingDay) return 'OPEN'; // Just opened a new one
    return 'OPEN'; // Currently open
};
