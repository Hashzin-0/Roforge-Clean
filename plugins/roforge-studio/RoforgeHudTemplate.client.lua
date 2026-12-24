local Workspace=game:GetService("Workspace")
local RunService=game:GetService("RunService")
local id=script:GetAttribute("RoforgeDocumentId")
local folder
for _,item in ipairs(Workspace:GetChildren()) do
    if item:IsA("Folder") and item:GetAttribute("RoforgeDocumentId")==id then
        folder=item
        break
    end
end
if not folder then return end
local distance=folder:GetAttribute("RoforgeHudDistance") or 10
local parts={}
for _,part in ipairs(folder:GetDescendants()) do
    if part:IsA("BasePart") then
        local pose=part:FindFirstChild("RoforgeHudPose")
        if pose and pose:IsA("CFrameValue") then
            part.Transparency=part:GetAttribute("RoforgeVisibleTransparency") or 0
            part.Anchored=true
            part.CanCollide=false
            part.CanTouch=false
            part.CanQuery=true
            table.insert(parts,{part=part,pose=pose})
        end
    end
end
local update=RunService.RenderStepped:Connect(function()
    local camera=Workspace.CurrentCamera
    if not camera then return end
    local anchor=camera.CFrame*CFrame.new(0,0,-distance)*CFrame.Angles(0,math.pi,0)
    for _,entry in ipairs(parts) do
        if entry.part.Parent then entry.part.CFrame=anchor*entry.pose.Value end
    end
end)
script.Destroying:Connect(function() update:Disconnect() end)