import type { UiNode } from "./schema";
import { studioProperties } from "./roblox-appearance";
import { serializeValue } from "./luau-export";

/** Studio-native check of exported instance identity, hierarchy and property values. */
export function studioParityConfig(root: UiNode): string {
  const lines = ["return {", "  panelName = " + JSON.stringify(root.name) + ",", "  nodes = {"];
  const visit = (node: UiNode, parentId?: string) => {
    const props = studioProperties(node);
    // Keep the same asset omission and vector-shape baking as RBXMX exporter.
    if ((node.editorData?.vectorShape || node.editorData?.uploadedImage) &&
        !(typeof props.Image === "string" && /^rbxassetid:\/\/[1-9][0-9]*$/.test(props.Image))) delete props.Image;
    const values = Object.entries(props).filter(([name]) => /^[A-Za-z][A-Za-z0-9]*$/.test(name) && name !== "Source");
    lines.push("    { id = " + JSON.stringify(node.id) + ", parentId = " + (parentId ? JSON.stringify(parentId) : "nil") +
      ", className = " + JSON.stringify(node.className) + ", props = {");
    for (const [key, value] of values) {
      lines.push("      [" + JSON.stringify(key) + "] = " + serializeValue(value) + ",");
    }
    lines.push("    } },");
    for (const child of node.children) {
      if (node.editorData?.vectorShape && (child.className === "UICorner" || child.className === "UIShadow")) continue;
      visit(child, node.id);
    }
  };
  visit(root);
  return [...lines, "  }", "}", ""].join("\n");
}

export const studioParityPluginSource = String.raw`-- Native Roblox Studio property audit for static Roforge RBXMX exports.
-- Save as a local plugin. It does not execute UI scripts, modify instances or use HTTP.
if not plugin then return end
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local StarterGui = game:GetService("StarterGui")
local toolbar = plugin:CreateToolbar("Roforge Studio Parity")
local button = toolbar:CreateButton("Audit Native UI", "Compare exported hierarchy and values against native Roblox instances", "")
button.ClickableWhenViewportHidden = true

local function closeNumber(a, b)
    return math.abs(a - b) < 0.0001
end
local function compare(a, b)
    if typeof(a) ~= typeof(b) then return false end
    local kind = typeof(a)
    if kind == "number" then return closeNumber(a, b) end
    if kind == "Color3" then return closeNumber(a.R,b.R) and closeNumber(a.G,b.G) and closeNumber(a.B,b.B) end
    if kind == "Vector2" then return closeNumber(a.X,b.X) and closeNumber(a.Y,b.Y) end
    if kind == "UDim" then return closeNumber(a.Scale,b.Scale) and closeNumber(a.Offset,b.Offset) end
    if kind == "UDim2" then return compare(a.X,b.X) and compare(a.Y,b.Y) end
    if kind == "Rect" then return compare(a.Min,b.Min) and compare(a.Max,b.Max) end
    if kind == "NumberSequence" or kind == "ColorSequence" then
        if #a.Keypoints ~= #b.Keypoints then return false end
        for i = 1, #a.Keypoints do
            local ap,bp = a.Keypoints[i],b.Keypoints[i]
            if not closeNumber(ap.Time,bp.Time) or not compare(ap.Value,bp.Value) then return false end
            if kind == "NumberSequence" and not closeNumber(ap.Envelope,bp.Envelope) then return false end
        end
        return true
    end
    return a == b
end
local function audit()
    local package = ReplicatedStorage:FindFirstChild("RoforgeUI")
    local modules = package and package:FindFirstChild("Modules")
    local source = modules and modules:FindFirstChild("StudioParityConfig")
    if not source or not source:IsA("ModuleScript") then
        warn("[Roforge Audit] Install ReplicatedStorage/RoforgeUI/Modules first.")
        return
    end
    local ok,config = pcall(require, source)
    if not ok or type(config) ~= "table" then
        warn("[Roforge Audit] Native parity config could not be read.")
        return
    end
    local panel = StarterGui:FindFirstChild(config.panelName)
    if not panel then
        local folder = package:FindFirstChild("Panels")
        panel = folder and folder:FindFirstChild(config.panelName)
    end
    if not panel then
        warn("[Roforge Audit] Static panel not found in StarterGui or RoforgeUI/Panels: " .. config.panelName)
        return
    end
    local nodes = {}
    local function register(instance)
        local marker = instance:FindFirstChild("__RoforgeId")
        if marker and marker:IsA("StringValue") then nodes[marker.Value] = instance end
    end
    register(panel)
    for _, instance in ipairs(panel:GetDescendants()) do register(instance) end
    local mismatches = 0
    local checked = 0
    local function errorMessage(message)
        mismatches += 1
        if mismatches <= 100 then warn("[Roforge Audit] " .. message) end
    end
    for _, expected in ipairs(config.nodes) do
        local node = nodes[expected.id]
        if not node then
            errorMessage("Missing ID " .. expected.id)
        else
            if node.ClassName ~= expected.className then
                errorMessage(expected.id .. ": class " .. node.ClassName .. " != " .. expected.className)
            end
            if expected.parentId then
                local expectedParent = nodes[expected.parentId]
                if node.Parent ~= expectedParent then errorMessage(expected.id .. ": incorrect parent") end
            end
            for property,value in pairs(expected.props) do
                local readable,actual = pcall(function() return node[property] end)
                checked += 1
                if not readable then
                    errorMessage(expected.id .. "." .. property .. ": not readable in this Studio version")
                elseif not compare(actual,value) then
                    errorMessage(expected.id .. "." .. property .. ": actual " .. tostring(actual) .. " != expected " .. tostring(value))
                end
            end
        end
    end
    if mismatches == 0 then
        print("[Roforge Audit] Native instance tree and " .. checked .. " properties verified in Roblox Studio.")
    else
        warn("[Roforge Audit] " .. mismatches .. " deviations in " .. checked .. " properties; check the Output window.")
    end
end
button.Click:Connect(audit)
`;
