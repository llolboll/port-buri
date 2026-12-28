import {run} from './game.js'
import {network} from './network.js'
import {inviteCode} from './rooms.js'

// A guest watches the host's game and does not need a local WebGL context.
if(location.hash.startsWith('#join=')){
 document.body.classList.add('invited')
 network(()=>({mode:'invite'}),()=>{},inviteCode(location.hash))
}else run()

