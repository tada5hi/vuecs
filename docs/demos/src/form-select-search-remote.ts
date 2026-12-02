import formControls from '@vuecs/forms';
import FormSelectSearchRemote from '@vuecs-examples/shared/views/FormSelectSearchRemote.vue';
import { createApp } from 'vue';
import { installIframeBridge } from './iframe-bridge';
import { installVuecs } from './shared';

const app = createApp(FormSelectSearchRemote);

installVuecs(app);
app.use(formControls);
app.mount('#app');

installIframeBridge();
