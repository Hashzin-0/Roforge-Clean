-- Roforge Studio | plugin local; somente Roblox Studio edit mode.
-- Recebe documentos JSON, nunca executa Luau remoto ou scripts de assets.
if not plugin then return end
local HTTP = game:GetService("HttpService")
local StarterGui = game:GetService("StarterGui")
local StarterPlayer = game:GetService("StarterPlayer")
local Workspace = game:GetService("Workspace")
local History = game:GetService("ChangeHistoryService")
local Selection = game:GetService("Selection")
local selectedRevision = HTTP:GenerateGUID(false)
local selectionDirty = true
local SETTINGS = "RoforgeStudio."
local sessionToken = plugin:GetSetting(SETTINGS.."token")
local applied = plugin:GetSetting(SETTINGS.."receipts") or {}
if type(applied) ~= "table" then applied = {} end
local running, processing = false, false
local wake, connectEvents
local eventStop, pairStop
local eventReady, dirty = false, false
local retryGeneration = 0
local failureDelay = 5
local liveDocuments = {}
local liveRevision = 0
local liveWatched = setmetatable({}, {__mode="k"})
local liveRootWatched = setmetatable({}, {__mode="k"})
local livePushPending = {}
local liveReconcilePending = {}
local applyingLiveSync = false
local allow = {}
for _,name in ipairs({
    "ScreenGui","Frame","TextLabel","TextButton","TextBox","ImageLabel","ImageButton",
    "ViewportFrame","VideoFrame","CanvasGroup","ScrollingFrame","UIListLayout","UIGridLayout",
    "UIPageLayout","UIPadding","UICorner","UIStroke","UIGradient","UIScale",
    "UIAspectRatioConstraint","UISizeConstraint","UITextSizeConstraint","UITableLayout",
    "UIFlexItem","UIShadow","BillboardGui","SurfaceGui"
}) do allow[name] = true end
local blocked = {Parent=true,Source=true,Archivable=true,ClassName=true}

local toolbar = plugin:CreateToolbar("Roforge Studio")
local toggle = toolbar:CreateButton("Roforge Studio","Abrir Roforge Studio","")
toggle.ClickableWhenViewportHidden = true
local dock = plugin:CreateDockWidgetPluginGui("RoforgeStudioBridge",
    DockWidgetPluginGuiInfo.new(Enum.InitialDockState.Right,false,false,340,290,300,240))
dock.Title = "Roforge Studio"
local frame = Instance.new("ScrollingFrame")
frame.Size = UDim2.fromScale(1,1)
frame.CanvasSize = UDim2.new()
frame.AutomaticCanvasSize = Enum.AutomaticSize.Y
frame.ScrollBarThickness = 4
frame.BorderSizePixel = 0
frame.BackgroundColor3 = Color3.fromRGB(28,31,38)
frame.Parent = dock
local stack = Instance.new("UIListLayout")
stack.Padding = UDim.new(0,8)
stack.Parent = frame
local pad = Instance.new("UIPadding")
pad.PaddingLeft = UDim.new(0,12)
pad.PaddingRight = UDim.new(0,12)
pad.PaddingTop = UDim.new(0,12)
pad.Parent = frame

local function button(text)
    local box = Instance.new("TextButton")
    box.Size=UDim2.new(1,0,0,32)
    box.Text=text
    box.TextSize=16
    box.BackgroundColor3=Color3.fromRGB(52,87,135)
    box.TextColor3=Color3.new(1,1,1)
    box.Parent=frame
    return box
end
local serverOrigin=plugin:GetSetting(SETTINGS.."origin") or "https://roforge.vercel.app"
local connect=button("Conectar conta Roforge")
local accountLabel=button("Conta Roforge: não vinculada")
accountLabel.Active=false
local refreshAccounts=button("Atualizar sessão")
local disconnect=button("Desconectar conta")
local live=button("Iniciar Live Build")
local status=Instance.new("TextLabel")
status.Size=UDim2.new(1,0,0,60)
status.TextWrapped=true
status.BackgroundTransparency=1
status.TextColor3=Color3.new(1,1,1)
status.TextSize=15
status.Text="Conecte sua conta pelo navegador."
status.Parent=frame
local function say(message) status.Text=message end
Selection.SelectionChanged:Connect(function()
    selectedRevision=HTTP:GenerateGUID(false)
    selectionDirty=true
    if wake and running then wake() end
end)
local function endpoint()
    local base=serverOrigin:gsub("/+$","")
    assert(base:match("^https://[%w%.%-]+$"),"Origem HTTPS inválida.")
    return base.."/api/studio",base
end
local function rpc(data,authenticated)
    local dest=endpoint()
    local headers={["Content-Type"]="application/json"}
    if authenticated then
        assert(sessionToken,"Conta não vinculada.")
        local _,origin=endpoint()
        assert(origin==plugin:GetSetting(SETTINGS.."origin"),"O servidor mudou. Reconecte a conta.")
        headers.Authorization="Bearer "..sessionToken
    end
    local response=HTTP:RequestAsync({Url=dest,Method="POST",Headers=headers,Body=HTTP:JSONEncode(data)})
    assert(response.Success,"Resposta HTTP "..tostring(response.StatusCode))
    local body=HTTP:JSONDecode(response.Body)
    assert(type(body)=="table" and not body.error,tostring(type(body)=="table" and body.error or "Resposta inesperada"))
    return body
end
local function convert(v)
    if type(v)~="table" then return v end
    if v.type=="UDim" then return UDim.new(v.scale,v.offset) end
    if v.type=="UDim2" then return UDim2.new(v.x.scale,v.x.offset,v.y.scale,v.y.offset) end
    if v.type=="Vector2" then return Vector2.new(v.x,v.y) end
    if v.type=="Vector3" then return Vector3.new(v.x,v.y,v.z) end
    if v.type=="Rect" then return Rect.new(v.min.x,v.min.y,v.max.x,v.max.y) end
    if v.type=="Color3" then return Color3.new(v.r,v.g,v.b) end
    if v.type=="EnumItem" then
        local kind=Enum[v.enumType]
        assert(kind and kind[v.value],"Enum inválido.")
        return kind[v.value]
    end
    if v.type=="NumberSequence" then
        local points={}
        for _,p in ipairs(v.keypoints) do
            table.insert(points,NumberSequenceKeypoint.new(p.time,p.value,p.envelope or 0))
        end
        return NumberSequence.new(points)
    end
    if v.type=="ColorSequence" then
        local points={}
        for _,p in ipairs(v.keypoints) do
            table.insert(points,ColorSequenceKeypoint.new(p.time,Color3.new(p.color.r,p.color.g,p.color.b)))
        end
        return ColorSequence.new(points)
    end
    error("Tipo de valor não suportado.")
end
local function property(instance,key,value)
    assert(type(key)=="string" and key:match("^[A-Za-z][A-Za-z0-9]*$") and not blocked[key],"Propriedade proibida.")
    assert(not instance:IsA("LuaSourceContainer"),"Scripts remotos proibidos.")
    if key=="CornerRadius" and instance:IsA("UICorner") then
        for _,k in ipairs({"TopLeftRadius","TopRightRadius","BottomRightRadius","BottomLeftRadius"}) do
            instance[k]=convert(value)
        end
        return
    end
    local v=convert(value)
    if key=="Asset" and type(v)=="string" and v:find("^rbxassetid://") then
        v=Content.fromAssetId(tonumber(v:match("%d+$")))
    end
    local ok,err=pcall(function() instance[key]=v end)
    assert(ok,"Propriedade "..key..": "..tostring(err))
end
local function applyGraphicStroke(instance,stroke)
    for _,child in ipairs(instance:GetChildren()) do
        if child.Name=="__RoforgeGraphicStroke" then child:Destroy() end
    end
    if not stroke or not instance:IsA("GuiObject") or stroke.style~="solid" or stroke.width<=0 then return end
        local manual=false
        for _,child in ipairs(instance:GetChildren()) do
            if child:IsA("UIStroke") and child.Name~="__RoforgeGlowStroke" and child.Enabled then manual=true end
        end
        if not manual then
            local function strokeColor(hex)
                return Color3.fromRGB(tonumber(hex:sub(2,3),16) or 255,tonumber(hex:sub(4,5),16) or 255,tonumber(hex:sub(6,7),16) or 255)
            end
            local border=Instance.new("UIStroke")
            border.Name="__RoforgeGraphicStroke"
            border.ApplyStrokeMode=Enum.ApplyStrokeMode.Border
            border.BorderStrokePosition=Enum.BorderStrokePosition.Inner
            border.Color=stroke.gradient and Color3.new(1,1,1) or strokeColor(stroke.color)
            if stroke.sizing=="scaled" and stroke.referenceSize then
                local ok=pcall(function() border.StrokeSizingMode=Enum.StrokeSizingMode.ScaledSize end)
                if ok then
                    border.Thickness=stroke.width/stroke.referenceSize
                else
                    border.Thickness=stroke.width
                    warn("Roforge: StrokeSizingMode indisponível; usando espessura fixa.")
                end
            else border.Thickness=stroke.width end
            if stroke.gradient and stroke.gradient.stops then
                local gradient=Instance.new("UIGradient")
                gradient.Name="__RoforgeStrokeGradient"
                gradient.Rotation=stroke.gradient.angle
                local colors,transparency={},{}
                for _,stop in ipairs(stroke.gradient.stops) do
                    table.insert(colors,ColorSequenceKeypoint.new(stop.at,strokeColor(stop.color)))
                    table.insert(transparency,NumberSequenceKeypoint.new(stop.at,1-(stop.opacity or 1)))
                end
                gradient.Color=ColorSequence.new(colors)
                gradient.Transparency=NumberSequence.new(transparency)
                gradient.Parent=border
            end
            instance.BorderSizePixel=0
            border.Parent=instance
        end
end
local function node(spec)
    assert(type(spec)=="table" and type(spec.id)=="string" and type(spec.name)=="string","Nó inválido.")
    assert(allow[spec.className],"Classe não autorizada.")
    local instance=Instance.new(spec.className)
    instance.Name=spec.name
    instance:SetAttribute("RoforgeId",spec.id)
    if spec.editorData and spec.editorData.responsiveMode then
        instance:SetAttribute("RoforgeResponsiveMode",spec.editorData.responsiveMode)
    end
    for k,v in pairs(spec.properties or {}) do property(instance,k,v) end
    for _,child in ipairs(spec.children or {}) do node(child).Parent=instance end
    if not (spec.editorData and spec.editorData.vectorShape) then
        applyGraphicStroke(instance,spec.editorData and spec.editorData.graphicStroke)
    end
    return instance
end
local function existing(id)
    for _,instance in ipairs(StarterGui:GetChildren()) do
        if instance:IsA("ScreenGui") and instance:GetAttribute("RoforgeDocumentId")==id then return instance end
    end
    for _,instance in ipairs(Workspace:GetChildren()) do
        if instance:IsA("Folder") and instance:GetAttribute("RoforgeDocumentId")==id then return instance end
    end
    return nil
end
local function encodeValue(value)
    local kind=typeof(value)
    if kind=="boolean" or kind=="number" or kind=="string" then return value end
    if kind=="UDim" then return {type="UDim",scale=value.Scale,offset=value.Offset} end
    if kind=="UDim2" then return {type="UDim2",x={scale=value.X.Scale,offset=value.X.Offset},y={scale=value.Y.Scale,offset=value.Y.Offset}} end
    if kind=="Vector2" then return {type="Vector2",x=value.X,y=value.Y} end
    if kind=="Vector3" then return {type="Vector3",x=value.X,y=value.Y,z=value.Z} end
    if kind=="Color3" then return {type="Color3",r=value.R,g=value.G,b=value.B} end
    if kind=="Rect" then return {type="Rect",min={x=value.Min.X,y=value.Min.Y},max={x=value.Max.X,y=value.Max.Y}} end
    if kind=="EnumItem" then return {type="EnumItem",enumType=value.EnumType.Name,value=value.Name} end
    if kind=="NumberSequence" then
        local keypoints={}
        for _,point in ipairs(value.Keypoints) do table.insert(keypoints,{time=point.Time,value=point.Value,envelope=point.Envelope}) end
        return {type="NumberSequence",keypoints=keypoints}
    end
    if kind=="ColorSequence" then
        local keypoints={}
        for _,point in ipairs(value.Keypoints) do table.insert(keypoints,{time=point.Time,color={r=point.Value.R,g=point.Value.G,b=point.Value.B}}) end
        return {type="ColorSequence",keypoints=keypoints}
    end
    return nil
end
local function findDocumentNode(document,id)
    local function visit(node)
        if node.id==id then return node end
        for _,child in ipairs(node.children or {}) do
            local found=visit(child)
            if found then return found end
        end
    end
    if document and document.root then
        local found=visit(document.root)
        if found then return found end
    end
    for _,part in ipairs(document and document.spatialParts or {}) do
        for _,node in ipairs(part.nodes or {}) do
            local found=visit(node)
            if found then return found end
        end
    end
end
local function readGuiChildren(container,document)
    local children={}
    for _,instance in ipairs(container:GetChildren()) do
        if instance.Name~="__RoforgeGraphicStroke" and allow[instance.ClassName] and instance.ClassName~="SurfaceGui" and instance.ClassName~="BillboardGui" and instance.ClassName~="ScreenGui" then
            local id=instance:GetAttribute("RoforgeId")
            if type(id)~="string" or id=="" then id=HTTP:GenerateGUID(false) instance:SetAttribute("RoforgeId",id) end
            local prior=findDocumentNode(document,id)
            local item=prior and table.clone(prior) or {id=id,className=instance.ClassName,name=instance.Name,properties={},children={}}
            item.id=id
            item.className=instance.ClassName
            item.name=instance.Name
            item.properties=table.clone(prior and prior.properties or {})
            local mode=instance:GetAttribute("RoforgeResponsiveMode")
            if mode=="auto" or mode=="fixed" then
                item.editorData=table.clone(prior and prior.editorData or {})
                item.editorData.responsiveMode=mode
                if instance:IsA("GuiObject") then
                    item.properties.Position=encodeValue(instance.Position)
                    item.properties.Size=encodeValue(instance.Size)
                end
                if instance:IsA("TextLabel") or instance:IsA("TextButton") or instance:IsA("TextBox") then
                    item.properties.TextScaled=instance.TextScaled
                    item.properties.TextWrapped=instance.TextWrapped
                end
            end
            item.children=readGuiChildren(instance,document)
            table.insert(children,item)
        end
    end
    return children
end
local function liveSurfaces(documentId)
    local surfaces={}
    for _,item in ipairs(StarterGui:GetChildren()) do
        if item:IsA("SurfaceGui") and item:GetAttribute("RoforgeDocumentId")==documentId then
            surfaces[item:GetAttribute("RoforgePartId") or "main"]=item
        end
    end
    for _,item in ipairs(Workspace:GetChildren()) do
        if item:IsA("Folder") and item:GetAttribute("RoforgeDocumentId")==documentId then
            for _,surface in ipairs(item:GetDescendants()) do
                if surface:IsA("SurfaceGui") and surface:GetAttribute("RoforgeId") then
                    local part=surface.Parent
                    local partId=part and part:GetAttribute("RoforgePartId") or "main"
                    if not surfaces[partId] then surfaces[partId]=surface end
                end
            end
        end
    end
    return surfaces
end
local function queueLiveSnapshot(documentId)
    if applyingLiveSync then return end
    if livePushPending[documentId] then return end
    livePushPending[documentId]=true
    task.delay(0.45,function()
        livePushPending[documentId]=nil
        local document=liveDocuments[documentId]
        if not document or not sessionToken then return end
        local ok,result=pcall(function()
            local reply=rpc({action="live_snapshot",documentId=documentId,expected_revision=liveRevision,document=document},true)
            if type(reply.revision)=="number" then liveRevision=reply.revision end
            plugin:SetSetting(SETTINGS.."liveRevision",liveRevision)
        end)
        if ok then say("Live sincronizado · revisao "..tostring(liveRevision))
        else say("Conflito/erro Live: "..tostring(result):sub(1,120)) end
    end)
end
local function reconcileLiveDocument(documentId)
    local document=liveDocuments[documentId]
    if not document then return end
    local root=existing(documentId)
    if root and root:IsA("ScreenGui") then
        document.root.name=root.Name
        document.root.children=readGuiChildren(root,document)
    end
    local surfaces=liveSurfaces(documentId)
    if surfaces.main then document.root.children=readGuiChildren(surfaces.main,document) end
    for _,part in ipairs(document.spatialParts or {}) do
        local surface=surfaces[part.id]
        if surface then part.nodes=readGuiChildren(surface,document) end
    end
    queueLiveSnapshot(documentId)
end
local function bindLiveDocument(documentId)
    local document=liveDocuments[documentId]
    if not document then return end
    local roots={}
    local root=existing(documentId)
    if root then table.insert(roots,root) end
    for _,surface in pairs(liveSurfaces(documentId)) do table.insert(roots,surface) end
    local function scheduleReconcile()
        if liveReconcilePending[documentId] then return end
        liveReconcilePending[documentId]=true
        task.defer(function()
            liveReconcilePending[documentId]=nil
            reconcileLiveDocument(documentId)
            bindLiveDocument(documentId)
        end)
    end
    local function watch(instance)
        if liveWatched[instance] then return end
        liveWatched[instance]=true
        instance.Changed:Connect(function(propertyName)
            if propertyName=="Name" then
                local id=instance:GetAttribute("RoforgeId")
                local target=id and findDocumentNode(document,id)
                if target then target.name=instance.Name queueLiveSnapshot(documentId) end
                return
            end
            local id=instance:GetAttribute("RoforgeId")
            local target=id and findDocumentNode(document,id)
            if not target or type(propertyName)~="string" or blocked[propertyName] then return end
            local ok,value=pcall(function() return encodeValue(instance[propertyName]) end)
            if ok and value~=nil then
                target.properties[propertyName]=value
                queueLiveSnapshot(documentId)
            end
        end)
    end
    for _,container in ipairs(roots) do
        watch(container)
        for _,instance in ipairs(container:GetDescendants()) do
            if allow[instance.ClassName] and instance.ClassName~="SurfaceGui" and instance.ClassName~="BillboardGui" then watch(instance) end
        end
        if not liveRootWatched[container] then
            liveRootWatched[container]=true
            container.DescendantAdded:Connect(function(instance)
                if allow[instance.ClassName] and instance.ClassName~="SurfaceGui" and instance.ClassName~="BillboardGui" then
                    if not instance:GetAttribute("RoforgeId") then instance:SetAttribute("RoforgeId",HTTP:GenerateGUID(false)) end
                    watch(instance)
                    scheduleReconcile()
                end
            end)
            container.DescendantRemoving:Connect(scheduleReconcile)
        end
    end
end
local function panel(spec,name,partId)
    local part=Instance.new("Part")
    part.Name=name
    part.Anchored=spec.anchored
    part.CanCollide=spec.canCollide
    part.Transparency=spec.transparency
    part.Size=Vector3.new(spec.size.x,spec.size.y,spec.size.z)
    part.CFrame=CFrame.new(spec.position.x,spec.position.y,spec.position.z)*
        CFrame.Angles(math.rad(spec.rotation.x),math.rad(spec.rotation.y),math.rad(spec.rotation.z))
    if spec.color then part.Color=Color3.fromHex(spec.color) end
    if partId then part:SetAttribute("RoforgePartId",partId) end
    local gui=Instance.new("SurfaceGui")
    gui.Name="SurfaceGui"
    gui.Face=Enum.NormalId[spec.face]
    gui.AlwaysOnTop=spec.alwaysOnTop
    gui.LightInfluence=spec.lightInfluence
    gui.SizingMode=Enum.SurfaceGuiSizingMode.PixelsPerStud
    gui.PixelsPerStud=spec.pixelsPerStud
    part.CanQuery=true
    gui.Parent=part
    return part,gui
end

-- Generated locally by the trusted plugin, not received from the API.
-- Camera-relative positions update only the HUD anchor; artists may Tween
-- each RoforgeHudPose.Value to rotate cards around their own panel.
local HUD_RUNTIME=[[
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
]]
local function purgeStudioSurfaces(documentId)
    for _,item in ipairs(StarterGui:GetChildren()) do
        if item:IsA("SurfaceGui") and item:GetAttribute("RoforgeDocumentId")==documentId then item:Destroy() end
    end
end
local function attachActiveSurface(part,original,documentId,partId)
    local active=original:Clone()
    active.Name=part.Name.."UI"
    active.Enabled=true
    active.Adornee=part
    active.ResetOnSpawn=false
    active:SetAttribute("RoforgeDocumentId",documentId)
    active:SetAttribute("RoforgePartId",partId or "main")
    active.Parent=StarterGui
    original.Enabled=false
end
local function makeHudPose(part,spec,base)
    -- Spatial Parts in advanced mode are local to the main panel; other Parts
    -- are local to the HUD anchor. No forced camera-facing on animation.
    local relative=CFrame.new(spec.position.x,spec.position.y,spec.position.z)*
        CFrame.Angles(math.rad(spec.rotation.x),math.rad(spec.rotation.y),math.rad(spec.rotation.z))
    if base then
        relative=CFrame.new(base.position.x,base.position.y,base.position.z)*
            CFrame.Angles(math.rad(base.rotation.x),math.rad(base.rotation.y),math.rad(base.rotation.z))*
            relative
    end
    local pose=Instance.new("CFrameValue")
    pose.Name="RoforgeHudPose"
    pose.Value=relative
    pose.Parent=part
    part:SetAttribute("RoforgeVisibleTransparency",spec.transparency)
    part.Transparency=1
    part.Anchored=true
    part.CanCollide=false
    part.CanTouch=false
    part.CanQuery=true
end
local function syncStudioSurfaces(documentId)
    local folder
    for _,item in ipairs(Workspace:GetChildren()) do
        if item:IsA("Folder") and item:GetAttribute("RoforgeDocumentId")==documentId then folder=item break end
    end
    if not folder then return end
    purgeStudioSurfaces(documentId)
    for _,part in ipairs(folder:GetDescendants()) do
        if part:IsA("BasePart") then
            local gui=part:FindFirstChildOfClass("SurfaceGui")
            if gui then
                attachActiveSurface(part,gui,documentId,part:GetAttribute("RoforgePartId"))
            end
        end
    end
end
local function build(payload)
    local doc=payload.document
    local documentId=payload.documentId
    assert(type(doc)=="table" and type(doc.root)=="table" and doc.root.className=="ScreenGui","Documento inválido.")
    local hud=doc.spatialTarget=="hud" and (doc.spatial3d~=nil or (doc.spatialParts and #doc.spatialParts>0))
    local created,world
    if doc.spatial3d then
        created=Instance.new("Folder")
        created.Name="Roforge Studio - "..doc.name
        local primary,g=panel(doc.spatial3d,doc.spatial3d.partName,nil)
        primary.Parent=created
        g:SetAttribute("RoforgeId",doc.root.id)
        for _,child in ipairs(doc.root.children or {}) do node(child).Parent=g end
        if hud then makeHudPose(primary,doc.spatial3d,nil) end
        for _,extra in ipairs(doc.spatialParts or {}) do
            local part,surface=panel(extra,extra.name,extra.id)
            part.CFrame=primary.CFrame*CFrame.new(extra.position.x,extra.position.y,extra.position.z)*
                CFrame.Angles(math.rad(extra.rotation.x),math.rad(extra.rotation.y),math.rad(extra.rotation.z))
            if hud then makeHudPose(part,extra,doc.spatial3d) end
            part.Parent=created
            for _,child in ipairs(extra.nodes or {}) do node(child).Parent=surface end
        end
        world=created
    else
        created=node(doc.root)
        if doc.spatialMode=="hybrid" then
            world=Instance.new("Folder")
            world.Name="Roforge Hybrid - "..documentId
            for _,extra in ipairs(doc.spatialParts or {}) do
                local part,surface=panel(extra,extra.name,extra.id)
                if hud then makeHudPose(part,extra,nil) end
                part.Parent=world
                for _,child in ipairs(extra.nodes or {}) do node(child).Parent=surface end
            end
        end
    end
    created:SetAttribute("RoforgeDocumentId",documentId)
    if world then
        world:SetAttribute("RoforgeDocumentId",documentId)
        if hud then world:SetAttribute("RoforgeHudDistance",doc.hudDistance or 10) end
    end
    local previous=existing(documentId)
    local previousWorld
    for _,item in ipairs(Workspace:GetChildren()) do
        if item:IsA("Folder") and item:GetAttribute("RoforgeDocumentId")==documentId then previousWorld=item break end
    end
    local scripts=StarterPlayer:FindFirstChild("StarterPlayerScripts")
    local oldRuntime=scripts and scripts:FindFirstChild("RoforgeHudRuntime-"..documentId)
    local newRuntime
    if hud then
        assert(scripts,"StarterPlayerScripts não encontrado.")
        newRuntime=Instance.new("LocalScript")
        newRuntime.Name="RoforgeHudRuntime-"..documentId
        newRuntime:SetAttribute("RoforgeDocumentId",documentId)
        newRuntime.Source=HUD_RUNTIME
    end
    if world then world.Parent=Workspace end
    if created~=world then created.Parent=StarterGui end
    if previous and previous~=created then previous:Destroy() end
    if previousWorld and previousWorld~=world then previousWorld:Destroy() end
    purgeStudioSurfaces(documentId)
    if world then syncStudioSurfaces(documentId) end
    if oldRuntime then oldRuntime:Destroy() end
    if newRuntime then newRuntime.Parent=scripts end
    pcall(function() Selection:Set({created}) end)
    if payload.live==true then
        liveDocuments[documentId]=payload.liveDocument or doc
        liveRevision=tonumber(payload.liveRevision) or liveRevision
        plugin:SetSetting(SETTINGS.."liveProjectId",documentId)
        plugin:SetSetting(SETTINGS.."liveRevision",liveRevision)
        bindLiveDocument(documentId)
    end
    return 1
end

local function findNode(root,id,partId)
    local scope=root
    if partId then
        scope=nil
        local searchRoot=root
        if root:IsA("ScreenGui") then
            searchRoot=Workspace:FindFirstChild("Roforge Hybrid - "..tostring(root:GetAttribute("RoforgeDocumentId"))) or root
        end
        for _,instance in ipairs(searchRoot:GetDescendants()) do
            if instance:IsA("BasePart") and instance:GetAttribute("RoforgePartId")==partId then scope=instance break end
        end
    end
    assert(scope,"Part não encontrada.")
    if scope:GetAttribute("RoforgeId")==id then return scope end
    for _,instance in ipairs(scope:GetDescendants()) do
        if instance:GetAttribute("RoforgeId")==id then return instance end
    end
    error("Nó não encontrado: "..tostring(id))
end
local function patch(payload)
    local root=existing(payload.documentId)
    assert(root,"Construa o documento antes de editar.")
    local backup=root:Clone()
    local lastCreated=nil
    local ok,result=pcall(function()
        local count=0
        for _,op in ipairs(payload.operations or {}) do
            if op.op=="addNode" then
                local parent
                if op.parentId then parent=findNode(root,op.parentId,op.partId)
                elseif root:IsA("ScreenGui") then parent=root
                else
                    local part=root:FindFirstChildWhichIsA("Part")
                    parent=part and part:FindFirstChildOfClass("SurfaceGui")
                end
                assert(parent,"Pai não encontrado.")
                local created=node(op.node)
                created.Parent=parent
                lastCreated=created
            elseif op.op=="removeNode" then
                local instance=findNode(root,op.nodeId,op.partId)
                assert(instance~=root and not instance:IsA("SurfaceGui"),"Raiz protegida.")
                instance:Destroy()
            elseif op.op=="renameNode" then
                findNode(root,op.nodeId,op.partId).Name=op.name
            elseif op.op=="setProperty" then
                property(findNode(root,op.nodeId,op.partId),op.property,op.value)
            elseif op.op=="removeProperty" then
                local instance=findNode(root,op.nodeId,op.partId)
                assert(not blocked[op.property],"Propriedade bloqueada.")
                local defaults=Instance.new(instance.ClassName)
                property(instance,op.property,defaults[op.property])
                defaults:Destroy()
            elseif op.op=="setGraphicStroke" then
                applyGraphicStroke(findNode(root,op.nodeId,op.partId),op.stroke)
            elseif op.op=="removeGraphicStroke" then
                applyGraphicStroke(findNode(root,op.nodeId,op.partId),nil)
            elseif op.op=="moveNode" then
                local instance=findNode(root,op.nodeId,op.partId)
                local dest=findNode(root,op.targetParentId,op.partId)
                assert(instance~=root and instance~=dest and not dest:IsDescendantOf(instance),"Reparenting inválido.")
                instance.Parent=dest
            else error("Operação não suportada.") end
            count+=1
        end
        return count
    end)
    if not ok then
        backup.Parent=root.Parent
        root:Destroy()
        error(result)
    end
    backup:Destroy()
    syncStudioSurfaces(payload.documentId)
    if lastCreated then pcall(function() Selection:Set({lastCreated}) end) end
    return result
end
local function insertAsset(payload,commandId)
    local id=tonumber(payload.assetId)
    assert(id and id>0 and id==math.floor(id),"Asset ID inválido.")
    local targets={Workspace=game:GetService("Workspace"),
        ReplicatedStorage=game:GetService("ReplicatedStorage"),
        ServerStorage=game:GetService("ServerStorage"),
        SoundService=game:GetService("SoundService")}
    local target=targets[payload.target]
    local valid={Sound={Workspace=true,ReplicatedStorage=true,SoundService=true},
        Animation={ReplicatedStorage=true,ServerStorage=true}}
    assert(target and valid[payload.assetType] and valid[payload.assetType][payload.target],
        "Destino não autorizado.")
    local instance
    if payload.assetType=="Sound" then
        instance=Instance.new("Sound")
        instance.SoundId="rbxassetid://"..payload.assetId
    elseif payload.assetType=="Animation" then
        instance=Instance.new("Animation")
        instance.AnimationId="rbxassetid://"..payload.assetId
    else error("Tipo de asset não suportado.") end
    instance.Name=payload.name or ("Roforge "..payload.assetType)
    instance:SetAttribute("RoforgeImportId",commandId)
    instance:SetAttribute("RoforgeAssetId",payload.assetId)
    instance.Parent=target
    pcall(function() Selection:Set({instance}) end)
    return 1
end
local selectedProperties = {}
for _,name in ipairs({
    "Name","Transparency","Reflectance","Anchored","CanCollide","Color","Material",
    "Visible","Enabled","Active","Size","Position","Rotation","AnchorPoint",
    "BackgroundColor3","BackgroundTransparency","BorderSizePixel",
    "Text","TextColor3","TextTransparency","TextSize","Image","ImageColor3","ImageTransparency"
}) do selectedProperties[name]=true end
local function managedInfo(instance)
    local ancestor=instance
    local documentId=nil
    local partId=nil
    while ancestor and ancestor~=game do
        if not partId then partId=ancestor:GetAttribute("RoforgePartId") end
        if ancestor:GetAttribute("RoforgeDocumentId") then
            documentId=ancestor:GetAttribute("RoforgeDocumentId")
            break
        end
        ancestor=ancestor.Parent
    end
    return documentId,partId
end
local function selectionReport()
    local objects={}
    local current=Selection:Get()
    for i=1,math.min(#current,50) do
        local instance=current[i]
        local documentId,partId=managedInfo(instance)
        local nodeId=instance:GetAttribute("RoforgeId")
        if type(documentId)~="string" or #documentId~=36 or not documentId:match("^[0-9a-fA-F%-]+$") then documentId=nil end
        if type(nodeId)~="string" then nodeId=nil end
        if type(partId)~="string" or #partId>64 then partId=nil end
        local managed=type(documentId)=="string"
        table.insert(objects,{
            name=instance.Name:sub(1,100),
            className=instance.ClassName:sub(1,80),
            path=instance:GetFullName():sub(1,240),
            managed=managed,
            documentId=managed and documentId or nil,
            nodeId=managed and nodeId or nil,
            partId=managed and type(partId)=="string" and partId or nil
        })
    end
    return {action="selection",revision=selectedRevision,objects=objects,truncated=#current>50}
end
local function selectManaged(payload)
    local targetInstances={}
    local seen={}
    for _,ref in ipairs(payload.targets or {}) do
        local root=existing(ref.documentId)
        assert(root,"Documento gerenciado não encontrado.")
        local instance=findNode(root,ref.nodeId,ref.partId)
        if not seen[instance] then
            table.insert(targetInstances,instance)
            seen[instance]=true
        end
    end
    assert(#targetInstances>0 and #targetInstances<=50,"Seleção fora do limite.")
    Selection:Set(targetInstances)
    return #targetInstances
end
local function editCurrentSelection(payload)
    assert(selectedRevision==payload.revision,"A seleção mudou; consulte studio_get_selection novamente.")
    local targets=Selection:Get()
    assert(#targets>0 and #targets<=50,"Seleção vazia ou maior que o permitido.")
    local changes=payload.changes
    assert(type(changes)=="table" and #changes>0 and #changes<=20,"Lote inválido.")
    for _,instance in ipairs(targets) do
        assert(instance~=game and not instance:IsA("LuaSourceContainer"),"Objeto não editável.")
        local documentId=managedInfo(instance)
        assert(documentId,"Somente elementos gerenciados pelo Roforge podem ser editados.")
        for _,change in ipairs(changes) do
            assert(selectedProperties[change.property],"Propriedade fora da lista permitida.")
        end
    end
    -- Restore every successful edit if any property fails mid-batch.
    local originals={}
    local ok,result=pcall(function()
        local count=0
        for _,instance in ipairs(targets) do
            for _,change in ipairs(changes) do
                local key=change.property
                originals[#originals+1]={instance=instance,key=key,value=instance[key]}
                property(instance,key,change.value)
                count+=1
            end
        end
        return count
    end)
    if not ok then
        for i=#originals,1,-1 do
            local original=originals[i]
            pcall(function() original.instance[original.key]=original.value end)
        end
        error(result)
    end
    return result
end
local function execute(command)
    for _,id in ipairs(applied) do
        if id==command.id then return {applied=0,message="Comando já aplicado em execução anterior."} end
    end
    local recording=nil
    pcall(function() recording=History:TryBeginRecording("Roforge Studio") end)
    local ok,value=pcall(function()
        if command.kind=="build" then return build(command.payload) end
        if command.kind=="patch" then return patch(command.payload) end
        if command.kind=="insert_asset" then return insertAsset(command.payload,command.id) end
        if command.kind=="select" then return selectManaged(command.payload) end
        if command.kind=="edit_selection" then return editCurrentSelection(command.payload) end
        error("Comando não autorizado.")
    end)
    if recording then pcall(function() History:FinishRecording(recording,
        ok and Enum.FinishRecordingOperation.Commit or Enum.FinishRecordingOperation.Cancel) end) end
    if not ok then error(value) end
    if command.kind=="patch" and liveDocuments[command.payload.documentId] and not applyingLiveSync then
        reconcileLiveDocument(command.payload.documentId)
        bindLiveDocument(command.payload.documentId)
    end
    table.insert(applied,command.id)
    while #applied>100 do table.remove(applied,1) end
    plugin:SetSetting(SETTINGS.."receipts",applied)
    return {applied=value}
end
-- Supabase Realtime uses Phoenix heartbeats to keep the socket alive. They do
-- not query the Roforge API or read project data.
local function subscribeRealtime(info,onReady,onChange,onDisconnect)
    assert(type(info)=="table" and type(info.url)=="string" and type(info.topic)=="string","Realtime indisponível.")
    assert(info.url:match("^wss://[%w%.%-]+/realtime/v1/websocket%?"),"Origem Realtime inválida.")
    assert(info.topic:match("^roforge%-[%a]+:[a-f0-9]+$") and #info.topic<=90,"Tópico inválido.")
    local stopped, socket, connections, attempt = false, nil, {}, 0
    local generation=0
    local open
    local function clear()
        generation=generation+1
        for _,connection in ipairs(connections) do connection:Disconnect() end
        connections={}
        if socket then pcall(function() socket:Close() end); socket=nil end
    end
    local function stop() stopped=true; clear() end
    local function failed()
        if stopped then return end
        clear()
        if onDisconnect then task.spawn(onDisconnect) end
        local ticket=generation
        attempt=math.min(attempt+1,6)
        task.delay(math.min(60,2^attempt)+math.random(),function()
            if not stopped and generation==ticket then open() end
        end)
    end
    open=function()
        if stopped then return end
        local ok,client=pcall(function()
            return HTTP:CreateWebStreamClient(Enum.WebStreamClientType.WebSocket,{Url=info.url})
        end)
        if not ok then failed(); return end
        socket=client
        local ticket=generation
        local ref, heartbeatRef, joined=1,nil,false
        local topic="realtime:"..info.topic
        local function send(t,e,p,r)
            if stopped or generation~=ticket or not socket then return false end
            local sent=pcall(function() socket:Send(HTTP:JSONEncode({topic=t,event=e,payload=p,ref=tostring(r) })) end)
            if not sent then failed() end
            return sent
        end
        local heartbeat
        heartbeat=function()
            if stopped or generation~=ticket or not joined then return end
            if heartbeatRef then failed(); return end
            ref=ref+1; heartbeatRef=tostring(ref)
            if send("phoenix","heartbeat",{},ref) then task.delay(25,heartbeat) end
        end
        table.insert(connections,client.Opened:Connect(function()
            send(topic,"phx_join",{config={broadcast={ack=false,self=false},presence={key=""},private=false}},1)
        end))
        table.insert(connections,client.MessageReceived:Connect(function(message)
            if stopped or generation~=ticket then return end
            local decoded,packet=pcall(function() return HTTP:JSONDecode(message) end)
            if not decoded or type(packet)~="table" then return end
            if packet.event=="phx_reply" and packet.ref=="1" and packet.topic==topic then
                if not packet.payload or packet.payload.status~="ok" then failed(); return end
                joined=true; attempt=0
                task.spawn(onReady)
                task.delay(25,heartbeat)
            elseif packet.event=="phx_reply" and packet.ref==heartbeatRef and packet.topic=="phoenix" then
                if not packet.payload or packet.payload.status~="ok" then failed(); return end
                heartbeatRef=nil
            elseif packet.topic==topic and packet.event=="broadcast" and packet.payload
                and (packet.payload.event=="changed" or packet.payload.event=="account_changed" or packet.payload.event=="session_revoked") then
                task.spawn(onChange,packet.payload.event)
            elseif packet.topic==topic and (packet.event=="phx_error" or packet.event=="phx_close") then
                failed()
            end
        end))
        table.insert(connections,client.Error:Connect(function() if generation==ticket then failed() end end))
        table.insert(connections,client.Closed:Connect(function() if generation==ticket then failed() end end))
        -- A failed handshake must also reconnect if no socket event arrives.
        task.delay(20,function() if not stopped and generation==ticket and not joined then failed() end end)
    end
    task.defer(open)
    return stop
end

local function scheduleRetry(ms)
    retryGeneration=retryGeneration+1
    local ticket=retryGeneration
    task.delay(math.max(1,ms/1000),function()
        if running and eventReady and ticket==retryGeneration and wake then wake() end
    end)
end
local function drain()
    if processing then return end
    processing=true
    while running and sessionToken and eventReady and dirty do
        dirty=false
        local ok,err=pcall(function()
            if selectionDirty then
                local report=selectionReport()
                local reported,reportError=pcall(function() rpc(report,true) end)
                if reported and selectedRevision==report.revision then selectionDirty=false end
                if not reported then warn("[Roforge Studio] Seleção não sincronizada: "..tostring(reportError)) end
            end
            local activeProject=plugin:GetSetting(SETTINGS.."liveProjectId")
            local response=rpc({action="pull",live_document_loaded=activeProject~=nil and liveDocuments[activeProject]~=nil},true)
            if response.live_sync then
                local update=response.live_sync
                applyingLiveSync=true
                local okBuild,buildError=pcall(function()
                    build({documentId=update.documentId,document=update.document,live=true,
                        liveDocument=update.document,liveRevision=update.revision})
                end)
                applyingLiveSync=false
                if not okBuild then error(buildError) end
                rpc({action="live_sync_ack",documentId=update.documentId,revision=update.revision},true)
                say("Live recebido do Roforge · revisão "..tostring(update.revision))
                dirty=true
            elseif response.live_active==false and activeProject then
                liveDocuments[activeProject]=nil
                plugin:SetSetting(SETTINGS.."liveProjectId",false)
                plugin:SetSetting(SETTINGS.."liveRevision",0)
                liveRevision=0
                say("Live encerrado. O projeto salvo continua disponível no Roforge.")
            end
            for _,command in ipairs(response.commands or {}) do
                local success,outcome=pcall(function() return execute(command) end)
                local result=success and outcome or {applied=0,message=tostring(outcome):sub(1,270)}
                local acked,ackError=pcall(function()
                    rpc({action="ack",command_id=command.id,status=success and "completed" or "failed",result=result},true)
                end)
                if not acked then warn("[Roforge Studio] ACK não entregue: "..tostring(ackError)) end
                say(success and "Comando aplicado no Studio." or ("Falha: "..tostring(result.message)))
                dirty=true
            end
            failureDelay=5
            if not dirty and response.retry_after_ms then scheduleRetry(response.retry_after_ms) end
        end)
        if not ok then
            dirty=false
            if tostring(err):find("HTTP 401",1,true) then
                running=false; eventReady=false
                live.Text="Iniciar Live Build"
                say("Sessão revogada. Conecte a conta novamente.")
                if eventStop then eventStop(); eventStop=nil end
                sessionToken=nil; plugin:SetSetting(SETTINGS.."token",false)
                accountLabel.Text="Conta Roforge: não vinculada"
            else
                say("Falha na sincronização: "..tostring(err):sub(1,100))
                scheduleRetry(failureDelay)
                failureDelay=math.min(60,failureDelay*2)
            end
        end
    end
    processing=false
end
wake=function()
    if not running or not eventReady then return end
    retryGeneration=retryGeneration+1
    dirty=true
    if not processing then task.spawn(drain) end
end
local function start()
    if not sessionToken then say("Conecte a conta primeiro.") return end
    if running then return end
    running=true
    liveRevision=tonumber(plugin:GetSetting(SETTINGS.."liveRevision")) or liveRevision
    selectionDirty=true
    live.Text="Pausar Live Build"
    say("Aguardando eventos do Roforge...")
    if eventReady then wake() elseif not eventStop and connectEvents then connectEvents() end
end
local function stop()
    running=false; dirty=false; retryGeneration=retryGeneration+1
    live.Text="Iniciar Live Build"
    say("Live Build pausado.")
end
local connecting=false
local function refreshAccount(silent)
    local ok,account=pcall(function() return rpc({action="account"},true) end)
    if ok then
        accountLabel.Text="Roforge: "..tostring(account.display_name)
        if not silent then say("Sessão Roforge validada.") end
    else
        accountLabel.Text="Conta Roforge: indisponível"
        if not silent then say("Não foi possível validar a sessão. Reconecte se necessário.") end
    end
    return ok,account
end
local function closeAccountEvents()
    if eventStop then eventStop(); eventStop=nil end
    eventReady=false
end
local accountConnecting=false
local function revokeLocalSession()
    closeAccountEvents(); stop()
    sessionToken=nil; plugin:SetSetting(SETTINGS.."token",false)
    accountLabel.Text="Conta Roforge: não vinculada"
    say("Sessão revogada. Conecte a conta novamente.")
end
connectEvents=function()
    if accountConnecting then return end
    closeAccountEvents()
    if not sessionToken then return end
    accountConnecting=true
    local token=sessionToken
    task.spawn(function()
        local ok,account=refreshAccount(true)
        accountConnecting=false
        if token~=sessionToken then return end
        if not ok or not account.realtime then
            if tostring(account):find("HTTP 401",1,true) then
                revokeLocalSession()
            else
                say("Não foi possível conectar os eventos. Tente Atualizar sessão.")
            end
            return
        end
        local function changed(kind)
            if token~=sessionToken then return end
            if kind=="session_revoked" then
                revokeLocalSession()
                return
            end
            if kind=="account_changed" then refreshAccount(true) end
            if running then wake() end
        end
        eventStop=subscribeRealtime(account.realtime,function()
            eventReady=true
            local valid,result=refreshAccount(true)
            if token~=sessionToken then return end
            if not valid then
                if tostring(result):find("HTTP 401",1,true) then revokeLocalSession() end
                return
            end
            if running then wake() end -- Catch up after every reconnect.
        end,changed,function() eventReady=false end)
    end)
end
refreshAccounts.MouseButton1Click:Connect(function()
    if sessionToken then
        if not eventStop then connectEvents() else refreshAccount() end
    else say("Conecte primeiro a conta Roforge.") end
end)
connect.MouseButton1Click:Connect(function()
    if connecting then return end
    connecting=true
    task.spawn(function()
        local ok,err=pcall(function()
            local _,origin=endpoint()
            local userId=game:GetService("StudioService"):GetUserId()
            assert(userId>0,"Entre no Roblox Studio antes de conectar.")
            local reply=rpc({action="connect_start",studio_name="Roblox Studio",roblox_id=tostring(userId)},false)
            if not connecting then return end
            say("Buscando a conta aberta no Roforge. Confira "..reply.comparison_code.." na aba do site e confirme.")
            local finished=false
            local function check()
                if finished or not connecting then return end
                local success,state=pcall(function()
                    return rpc({action="connect_poll",request_id=reply.request_id,device_secret=reply.device_secret},false)
                end)
                if success and state.approved and not finished and connecting then
                    finished=true; connecting=false
                    if pairStop then pairStop(); pairStop=nil end
                    stop(); closeAccountEvents()
                    sessionToken=reply.device_secret
                    plugin:SetSetting(SETTINGS.."token",sessionToken)
                    plugin:SetSetting(SETTINGS.."origin",origin)
                            connectEvents()
                    start()
                end
            end
            pairStop=subscribeRealtime(reply.realtime,check,check)
            task.delay(600,function()
                if not finished and connecting then
                    finished=true; connecting=false
                    if pairStop then pairStop(); pairStop=nil end
                    say("Solicitação expirada. Conecte novamente.")
                end
            end)
        end)
        if not ok then
            connecting=false
            say("Falha na conexão: "..tostring(err):sub(1,100))
        end
    end)
end)
disconnect.MouseButton1Click:Connect(function()
    connecting=false
    if pairStop then pairStop(); pairStop=nil end
    if sessionToken then
        local ok=pcall(function() rpc({action="disconnect"},true) end)
        if not ok then say("Não foi possível revogar a sessão no servidor.") return end
    end
    stop()
    closeAccountEvents()
    sessionToken=nil
    plugin:SetSetting(SETTINGS.."token",false)
    accountLabel.Text="Conta Roforge: não vinculada"
    say("Conta desconectada.")
end)
live.MouseButton1Click:Connect(function() if running then stop() else start() end end)
toggle.Click:Connect(function() dock.Enabled=not dock.Enabled end)
plugin.Unloading:Connect(function()
    connecting=false
    if pairStop then pairStop() end
    closeAccountEvents()
    stop()
end)
if sessionToken then connectEvents() end
