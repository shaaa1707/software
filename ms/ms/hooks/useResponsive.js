import { useDevice } from "./useDevice";

// Returns a complete set of layout values pre-calculated for current device
export function useResponsive() {
  const device = useDevice();

  const layout = {
    // Sidebar
    sidebarWidth: device.isDesktop ? 240 : device.isTablet ? 200 : 0,
    showSidebar: device.isDesktop || device.isTablet,
    showBottomNav: device.isMobile,

    // Spacing
    pagePadding: device.isMobile ? "16px" : device.isTablet ? "24px" : "32px",
    cardGap: device.isMobile ? 12 : device.isTablet ? 16 : 20,
    sectionGap: device.isMobile ? 20 : device.isTablet ? 28 : 40,

    // Grid columns
    gridCols: device.isMobile ? 1 : device.isTablet ? 2 : 3,
    statsCols: device.isMobile ? 2 : device.isTablet ? 3 : 4,
    taskCols: device.isMobile ? 1 : device.isTablet ? 2 : 3,

    // Typography
    headingSize: device.isMobile ? "22px" : device.isTablet ? "26px" : "32px",
    subheadingSize: device.isMobile ? "15px" : device.isTablet ? "17px" : "20px",
    bodySize: device.isMobile ? "13px" : "14px",
    labelSize: device.isMobile ? "11px" : "12px",

    // Cards
    cardPadding: device.isMobile ? "14px" : device.isTablet ? "18px" : "24px",
    cardRadius: device.isMobile ? "14px" : "16px",

    // Buttons
    btnPadding: device.isMobile ? "10px 16px" : "10px 20px",
    btnFontSize: device.isMobile ? "13px" : "14px",
    iconBtnSize: device.isMobile ? 36 : 40,

    // Modals
    modalWidth: device.isMobile ? "100%" : device.isTablet ? "560px" : "720px",
    modalRadius: device.isMobile ? "20px 20px 0 0" : "20px",
    modalBottom: device.isMobile ? 0 : "auto",

    // Table
    showTableHeaders: !device.isMobile,
    tableLayout: device.isMobile ? "cards" : "table",

    // Charts
    chartHeight: device.isMobile ? 200 : device.isTablet ? 260 : 320,

    // Nav
    navItemLabel: !device.isMobile || device.orientation === "landscape",
    topBarHeight: device.isMobile ? 56 : 64,
    bottomNavHeight: device.isMobile ? 64 : 0,

    // Raw device info
    ...device,
  };

  return layout;
}
