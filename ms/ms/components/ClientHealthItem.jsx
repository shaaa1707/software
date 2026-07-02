import React from 'react';

const ClientHealthItem = React.memo(({ client, getAvatarColor }) => {
    return (
        <div style={{ 
            display: "flex", 
            alignItems: "center", 
            padding: "12px 0", 
            borderBottom: `1px solid #f3f4f6`, 
            gap: 12 
        }}>
            <div style={{ 
                width: 36, 
                height: 36, 
                borderRadius: "50%", 
                background: getAvatarColor(client.name || client.companyName), 
                color: "white", 
                display: "flex", 
                alignItems: "center", 
                justifyContent: "center", 
                fontSize: 14, 
                fontWeight: 700, 
                flexShrink: 0 
            }}>
                {(client.name || client.companyName || "?").slice(0, 1)}
            </div>
            <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: "#1a1a2e" }}>{client.name || client.companyName}</div>
                <div style={{ height: 6, background: "#f0f0f0", borderRadius: 3, marginTop: 6, overflow: "hidden" }}>
                    <div style={{ 
                        width: `${client.health.score}%`, 
                        height: "100%", 
                        background: client.health.color, 
                        borderRadius: 3,
                        transition: "width 0.5s ease-out"
                    }} />
                </div>
            </div>
            <div style={{ fontSize: 13, fontWeight: 800, color: client.health.color }}>{client.health.score}%</div>
        </div>
    );
});

ClientHealthItem.displayName = 'ClientHealthItem';

export default ClientHealthItem;
