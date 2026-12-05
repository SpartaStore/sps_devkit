fx_version 'cerulean'
game 'gta5'
lua54 'yes'

name 'sps_devkit'
author 'SPARTA STORE'
description 'SPS DEVKIT - all-in-one FiveM development toolkit (coordinates, inspector, zones, props, projects, exports)'
version '1.2.0'
repository 'https://github.com/SpartaStore/sps_devkit'
license 'MIT'

ui_page 'web/index.html'

shared_scripts {
    'shared/constants.lua',
    'shared/utils.lua',
    'shared/geometry.lua',
    'shared/validation.lua',
    'config/config.lua',
    'config/keybinds.lua',
    'locales/locale.lua',
    'locales/en.lua',
}

server_scripts {
    'config/permissions.lua',
    'server/permissions.lua',
    'server/main.lua',
}

client_scripts {
    'client/nui.lua',
    'client/main.lua',
    'client/draw.lua',
    'client/raycast.lua',
    'client/projects.lua',
    'client/coordinates.lua',
    'client/inspector.lua',
    'client/zones.lua',
    'client/props.lua',
    'client/world.lua',
}

-- Only production NUI files are shipped to clients.
-- The browser preview mock (web/dev/) is intentionally NOT listed here.
files {
    'web/index.html',
    'web/css/*.css',
    'web/js/*.js',
    'web/js/core/*.js',
    'web/js/ui/*.js',
    'web/js/pages/*.js',
    'web/locales/*.json',
    'web/assets/*.png',
    'web/fonts/*.ttf',
}
