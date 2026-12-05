import { startRouter } from './app/router'
import { t } from './i18n/text'
import './ui/style.css'

document.title = t('app.title')
startRouter(document.getElementById('app')!)
