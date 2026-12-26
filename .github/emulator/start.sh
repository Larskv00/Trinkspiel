#!/bin/bash
# Starts a phone like the one in question: 1080 x 2340 pixels, 360 x 780 dp, three buttons at the bottom.
set -e
export ANDROID_AVD_HOME=$HOME/.android/avd
mkdir -p "$ANDROID_AVD_HOME"
image="system-images;android-$1;google_apis;x86_64"
echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm4all.rules > /dev/null
sudo udevadm control --reload-rules && sudo udevadm trigger --name-match=kvm
tools=$ANDROID_HOME/cmdline-tools/latest/bin
(yes || true) | $tools/sdkmanager --licenses > /dev/null 2>&1 || true
$tools/sdkmanager --install emulator platform-tools "$image" | tail -1
echo no | $tools/avdmanager create avd -n phone -k "$image" --force
config=$ANDROID_AVD_HOME/phone.avd/config.ini
sed -i '/hw.lcd/d;/hw.ramSize/d;/hw.keyboard/d;/hw.cpu.ncore/d;/hw.mainKeys/d;/disk.dataPartition/d' $config
printf 'hw.lcd.width=1080\nhw.lcd.height=2340\nhw.lcd.density=480\nhw.ramSize=4096\nhw.keyboard=no\nhw.mainKeys=no\nhw.cpu.ncore=4\ndisk.dataPartition.size=4G\n' >> $config
nohup $ANDROID_HOME/emulator/emulator -avd phone -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect -camera-back none -camera-front none > /tmp/emulator.log 2>&1 &
adb=$ANDROID_HOME/platform-tools/adb
timeout 400 $adb wait-for-device shell 'while [ -z "$(getprop sys.boot_completed)" ]; do sleep 2; done'
sleep 8
$adb shell cmd overlay enable-exclusive --category com.android.internal.systemui.navbar.threebutton || true
sleep 3
$adb shell cmd overlay list | grep -i navbar || true
$adb shell dumpsys window displays | grep -iE 'navigationBars|mStable=' | head -4 || true
$adb shell settings put global hide_error_dialogs 1
$adb shell settings put secure show_ime_with_hard_keyboard 1
$adb shell wm size; $adb shell wm density; $adb shell getprop ro.product.cpu.abilist
echo "$ANDROID_HOME/platform-tools" >> "$GITHUB_PATH"
