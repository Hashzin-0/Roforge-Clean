# Example — Developer Product prompt and receipt boundary

## Client prompt

    --!strict
    local MarketplaceService = game:GetService("MarketplaceService")
    local Players = game:GetService("Players")
    local player = Players.LocalPlayer
    local PRODUCT_ID = 123456789 -- Replace with real Developer Product ID.
    local prompting = false

    local function promptPurchase()
        if prompting then return end
        prompting = true
        local ok, err = pcall(function()
            MarketplaceService:PromptProductPurchase(player, PRODUCT_ID)
        end)
        if not ok then
            prompting = false
            warn("Unable to open purchase prompt:", err)
        end
    end

    MarketplaceService.PromptProductPurchaseFinished:Connect(function(userId, productId, _isPurchased)
        if userId ~= player.UserId or productId ~= PRODUCT_ID then return end
        prompting = false
        -- Prompt lifecycle signal only. Ask coordinator to reconcile.
        -- Never grant the product here.
    end)

## Server receipt ownership

    --!strict
    local MarketplaceService = game:GetService("MarketplaceService")
    local Players = game:GetService("Players")
    local COINS_PRODUCT_ID = 123456789
    local COINS_GRANT = 500

    local function processCoinsReceipt(receiptInfo)
        local player = Players:GetPlayerByUserId(receiptInfo.PlayerId)
        if not player then
            return Enum.ReceiptDecision.NotProcessedYet
        end
        -- Existing adapter atomically records PurchaseId and grants currency.
        local success, granted = pcall(function()
            return EconomyService:GrantDeveloperProductReceipt(
                player, receiptInfo.PurchaseId, COINS_PRODUCT_ID, COINS_GRANT
            )
        end)
        if not success or granted ~= true then
            return Enum.ReceiptDecision.NotProcessedYet
        end
        return Enum.ReceiptDecision.Processed
    end

    MarketplaceService:BindReceiptHandler(
        Enum.ReceiptType.DeveloperProduct,
        processCoinsReceipt,
        { COINS_PRODUCT_ID }
    )

EconomyService:GrantDeveloperProductReceipt is a project adapter, not Roblox built-in API. It must durably and atomically handle receipt identity plus benefit. If BindReceiptHandler is unavailable, integrate the ID into the one existing ProcessReceipt dispatcher rather than assigning another callback. Review existing profile system and cross-server idempotency before use.
