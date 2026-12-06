import { startRouter } from './app/router'
import { t } from './i18n/text'
import { mountPip } from './ui/panda'
import './ui/style.css'

document.title = t('app.pageTitle')
mountPip(document.body)
startRouter(document.getElementById('app')!)
