import React from 'react';

const StatCard = React.memo(({ icon, val, lbl, sub, subC, color, onClick }) => {
    return (
        <div 
            onClick={onClick} 
            style={{
                background: 'var(--card-bg)', 
                borderRadius: 12, 
                padding: "18px 20px", 
                border: "1px solid var(--card-border)",
                cursor: "pointer", 
                transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
                boxShadow: "var(--shadow-sm)"
            }}
            onMouseEnter={(e) => {
                e.currentTarget.style.transform = "translateY(-4px)";
                e.currentTarget.style.boxShadow = "var(--shadow-lg)";
                e.currentTarget.style.borderColor = "var(--accent-light)";
            }}
            onMouseLeave={(e) => {
                e.currentTarget.style.transform = "translateY(0)";
                e.currentTarget.style.boxShadow = "var(--shadow-sm)";
                e.currentTarget.style.borderColor = "var(--card-border)";
            }}
        >
            <div style={{ 
                width: 38, 
                height: 38, 
                borderRadius: 10, 
                background: color, 
                display: "flex", 
                alignItems: "center", 
                justifyContent: "center", 
                fontSize: 20 
            }}>
                {icon}
            </div>
            <div style={{ fontSize: 28, fontWeight: 800, color: "var(--text)", marginTop: 10 }}>{val}</div>
            <div style={{ fontSize: 11, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: 0.8, fontWeight: 700 }}>{lbl}</div>
            <div style={{ fontSize: 11, color: subC || "var(--text-muted)", marginTop: 2 }}>{sub}</div>
        </div>
    );
});

StatCard.displayName = 'StatCard';

export default StatCard;
