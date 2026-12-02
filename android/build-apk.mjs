// Giardino – compila l'app Android in dist-android/Giardino.apk (build debug, firmata con la chiave debug).
// Strumenti come in FarmaScudo: Android SDK in ~/Android/Sdk (o ANDROID_HOME),
// JDK 17+ (JAVA_HOME o ~/.local/share/fs-tools/jdk21), Gradle (~/.local/share/fs-tools/gradle-*).
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, mkdirSync, copyFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

const AND = fileURLToPath(new URL('./', import.meta.url));
const ROOT = join(AND, '..');
const TOOLS = join(homedir(), '.local/share/fs-tools');

const sdk = process.env.ANDROID_HOME || join(homedir(), 'Android/Sdk');
writeFileSync(join(AND, 'local.properties'), `sdk.dir=${sdk}\n`);
const javaHome = process.env.JAVA_HOME && existsSync(process.env.JAVA_HOME) ? process.env.JAVA_HOME : join(TOOLS, 'jdk21');
const gradleDir = existsSync(TOOLS) ? readdirSync(TOOLS).find(d => d.startsWith('gradle-')) : null;
const gradle = gradleDir ? join(TOOLS, gradleDir, 'bin/gradle') : 'gradle';
execFileSync(gradle, ['--no-daemon', '-q', 'assembleDebug'], { cwd: AND, stdio: 'inherit', env: { ...process.env, JAVA_HOME: javaHome, ANDROID_HOME: sdk } });

const out = join(ROOT, 'dist-android'); mkdirSync(out, { recursive: true });
copyFileSync(join(AND, 'app/build/outputs/apk/debug/app-debug.apk'), join(out, 'Giardino.apk'));
console.log('✓ dist-android/Giardino.apk');
