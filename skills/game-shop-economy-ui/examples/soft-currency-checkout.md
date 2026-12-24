# Example — Soft-currency checkout

    --!strict
    local HttpService = game:GetService("HttpService")
    local ReplicatedStorage = game:GetService("ReplicatedStorage")
    local PurchaseOffer = ReplicatedStorage.Remotes:WaitForChild("PurchaseOffer") :: RemoteFunction

    local function requestPurchase(offerKey: string)
        local requestId = HttpService:GenerateGUID(false)
        local ok, result = pcall(function()
            return PurchaseOffer:InvokeServer({
                offerKey = offerKey,
                requestId = requestId,
                quantity = 1,
            })
        end)
        if not ok then
            return { status = "retryable_failure", requestId = requestId }
        end
        return result
    end

Client sends no price, balance, discount or grant payload.

    --!strict
    local function handlePurchase(player: Player, request)
        if typeof(request) ~= "table" then
            return { status = "invalid_request" }
        end
        if not isValidOfferKey(request.offerKey) or not isValidRequestId(request.requestId) then
            return { status = "invalid_request" }
        end
        if not rateLimiter:Allow(player, "shop-purchase") then
            return { status = "rate_limited" }
        end
        local outcome = EconomyService:PurchaseOffer(player, request.offerKey, request.requestId)
        return toSafeShopResponse(outcome)
    end

EconomyService:PurchaseOffer is a project adapter, not Roblox API. It resolves price from server catalog and commits debit/grant idempotently using existing durable profile/ledger design. A replayed requestId returns the same outcome and never debits/grants again.
