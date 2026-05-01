import 'source-map-support/register';
import { ManagedExtension } from 'airdcpp-extension';
import init from './main';

ManagedExtension(init, {});
