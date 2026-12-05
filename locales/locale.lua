-- SPS DEVKIT - minimal locale system (Lua side). UI strings live in web/locales/*.json.
Locales = Locales or {}

--- Translate a key using Config.Locale, falling back to English, then to the key itself.
--- Extra arguments are passed to string.format.
function _L(key, ...)
    local lang = (Config and Config.Locale) or 'en'
    local dict = Locales[lang] or Locales.en or {}
    local s = dict[key] or (Locales.en and Locales.en[key]) or key
    if select('#', ...) > 0 then
        local ok, res = pcall(string.format, s, ...)
        if ok then return res end
    end
    return s
end
