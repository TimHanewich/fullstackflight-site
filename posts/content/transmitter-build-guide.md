---
id: transmitter-build-guide
title: 'Centauri Transmitter Build Guide'
description: 'A step-by-step guide for building and using the Centauri Transmitter'
---

# Centauri Transmitter Build Guide

Welcome to the *Centauri Transmitter* build! This guide walks you step by step through assembling the USB-connected transceiver platform, loading its Raspberry Pi Pico firmware, and setting up the transmitter software on your computer.

Centauri is the open-source drone ecosystem behind *Full Stack Flight*, built around a simple idea: **learn the whole drone, not just fly the drone.** Here you'll see how a gamepad, computer, and radio work together to send pilot commands to the quadcopter and receive telemetry back.

Expect some 3D printing, soldering, software setup, and troubleshooting along the way. Take your time, double-check your connections, and keep the quadcopter's propellers off during initial testing. Let's go!

## Acquire Necessary Components

Acquire the necessary Centauri Transmitter Kit from the shop, as this kit contains everything you will need to put together the *Transmitter Platform* that will be USB-attached to your computer, acting as the control interface that the pilot uses to communicate with your *Centauri Quadcopter*.

We'll start with the Transmitter Carrier Board, the key component in the Transmitter:

![PCB](https://github.com/TimHanewich/fullstackflight-site/releases/download/ebda2251/qVmFbOf.jpeg)

This printed circuit board completes all necessary connections between the electrical components required in this transmitter platform.

## 3D Printing

Be sure to also print the custom-designed frame for the Transmitter Carrier Board as well, shown below. You can find the `.stl` files for this [on Thingiverse](https://www.thingiverse.com/thing:7458279).

You can open those `.stl` files in a slicer like [Cura](https://ultimaker.com/software/ultimaker-cura/) to prepare it for printing on your particular 3D printer!

![cura](https://github.com/TimHanewich/fullstackflight-site/releases/download/ebda2251/zRULLsM.png)

And when finished, it should look something like this.

![3d print](https://github.com/TimHanewich/fullstackflight-site/releases/download/ebda2251/WMfH8Ed.jpeg)

## Carrier Board Assembly

Step by step, we'll solder each electrical component onto the carrier board, starting first with the Raspberry Pi Pico, the "brain" of this transmitter platform. We'll do so by first soldering **male header pins** into the carrier board.

Place your carrier board in a pair of helping hands, held like so:

![helping hands](https://github.com/TimHanewich/fullstackflight-site/releases/download/ebda2251/jJtKxwx.jpeg)

Take a strip of 20 male header pins and place them on one side of the carrier board's pico footprint, shown below:

![header pins](https://github.com/TimHanewich/fullstackflight-site/releases/download/ebda2251/6Yc3cPV.jpeg)

To solder these header pins in, we will have to access *the back side* of the carrier board. So, flip the carrier board over, securing it with one helping hand and holding the header pins with the other, shown here:

![flipped](https://github.com/TimHanewich/fullstackflight-site/releases/download/ebda2251/clq3zch.jpeg)

![flipped2](https://github.com/TimHanewich/fullstackflight-site/releases/download/ebda2251/dSw76yh.png)

As you can see in the photo above, the exposed bottoms of the pins are where we will use our soldering iron to apply a bit of solder, completing each pin's electrical connection with the board's pad it is inserted in. However, we do *not* want to do these all at once right now! *First*, we will do *only one*. The reason for this is because we want the ability to re-heat that solder on that one pin as we *readjust* the exact positioning of the first header pin strip.

![only one](https://github.com/TimHanewich/fullstackflight-site/releases/download/ebda2251/jacIYvw.png)

Once you have soldered that one down with the header pins aligned how you want, now go ahead and solder the remainder of the pins on the underside!

![soldering_gif](https://github.com/TimHanewich/fullstackflight-site/releases/download/4f91a698/solder_pins.gif)

And once done, it should look something like this!

![solder_remainder](https://github.com/TimHanewich/fullstackflight-site/releases/download/ebda2251/lYkXup4.png)

And now, repeat this with another 20-pin strip on the other side as well:

First, placing it using helping hands.

![Build photo 1](https://github.com/TimHanewich/fullstackflight-site/releases/download/ebda2251/V6wOmjJ.png)

And then soldering all 20 pins down once satisfied with the alignment.

![Build photo 2](https://github.com/TimHanewich/fullstackflight-site/releases/download/ebda2251/rtH5gEL.png)

Now, with all necessary header pins soldered to the board, slide your Raspberry Pi Pico onto the pins. If there is a minor misalignment, it will be challenging to slide it over. You can gently use pliers to bend the header pins into place necessary for the pico to slip on with relative ease.

![Build photo 3](https://github.com/TimHanewich/fullstackflight-site/releases/download/ebda2251/n3J5sXv.png)

![gif of soldering the top of the pico too](https://github.com/TimHanewich/fullstackflight-site/releases/download/4e99ef46/solder_pico.gif)

With the Pico now soldered on, we can move onto soldering the HC-12, the radio communication module. Similarly to how you soldered the header pins of the pico to the board, break off a short strip of 5 header pins and solder them under the HC-12 like so. Alternatively, you can also directly solder the strip of 5 pins to the carrier board and slip the HC-12 over it like you did with the pico. I had this HC-12 pre-soldered sitting around so did it this way!

![Build photo 4](https://github.com/TimHanewich/fullstackflight-site/releases/download/ebda2251/uTEaVUh.png)

![Build photo 5](https://github.com/TimHanewich/fullstackflight-site/releases/download/ebda2251/DlIByR6.png)

![Build photo 7](https://github.com/TimHanewich/fullstackflight-site/releases/download/ebda2251/4hXArm7.png)

And now we will move on to soldering the first capacitor: the 100 uF capacitor. The circular footprint on the carrier board marks the location it should be soldered to. The photo below depicts which leg belongs in which hole. As you can see, the long leg of the capacitor (the positive leg) belongs in the positive hole while the short leg (negative) belongs in the negative hole.

![Build photo 8](https://github.com/TimHanewich/fullstackflight-site/releases/download/ebda2251/SG6acHu.png)

After placing it in, solder it to the carrier board on the underside. I am using helping hands here to hold the two legs taut against the board. 

![Build photo 9](https://github.com/TimHanewich/fullstackflight-site/releases/download/ebda2251/VTQBPzb.png)

Be sure to trim the long legs of the capacitor with scissors after soldering it down (also depicted in a photo further down).

Now the large capacitor is soldered down!

![Build photo 10](https://github.com/TimHanewich/fullstackflight-site/releases/download/ebda2251/bLPPKdn.png)

Now you can move on to the 0.1 uF capacitor, the smaller ceramic capacitor. Follow a very similar process - **however**, note the smaller capacitor does *not* have a positive/negative leg. It is not polarized and thus it does not matter which leg you use in either hole.

![Build photo 12](https://github.com/TimHanewich/fullstackflight-site/releases/download/ebda2251/JD5Sx6b.png)

Similarly with the large capacitor, trim the excess length of the legs after soldering it down:

![Build photo 13](https://github.com/TimHanewich/fullstackflight-site/releases/download/ebda2251/9bx2mmr.png)

Follow a very similar process for the ferrite bead! The image below shows the soldering on the underside as well as the legs that need to be trimmed.

![Build photo 14](https://github.com/TimHanewich/fullstackflight-site/releases/download/ebda2251/xVHc2E6.png)

Nice work! Now all electrical components are soldered to the board.

## Connect the USB Adapter

Next, we will solder in the communication connection wires that allow the PC (via USB) to communicate with this platform. You can see in the photo below, there are four remaining pads that will be soldered directly to the CP2102's pins.

![Build photo 16](https://github.com/TimHanewich/fullstackflight-site/releases/download/ebda2251/Vcf1ile.png)

For now, you can solder down 4 placeholder wires, each being of ~12 inches or so in length.

![Build photo 17](https://github.com/TimHanewich/fullstackflight-site/releases/download/ebda2251/ODe3riV.png)

![soldering_placeholder_wires](https://github.com/TimHanewich/fullstackflight-site/releases/download/f881f7b0/solder_wires.gif)

And like before, it is very important to trim the excess length under the board; otherwise you risk a short!

![Build photo 18](https://github.com/TimHanewich/fullstackflight-site/releases/download/ebda2251/pgouCcE.png)

With the placeholder wires soldered to the board, get out your CP2102!

![Build photo 19](https://github.com/TimHanewich/fullstackflight-site/releases/download/ebda2251/jC7q36H.png)

**Before moving on**, slip a short bit of heat shrink tubing over each placeholder wire. You must do this now as you will not be able to once you solder the placeholder wires to the pins in the next step!

Solder each placeholder wire to the appropriate pin on the CP2102.

|Carrier Board Pad|CP2102|
|-|-|
|+5V|+5V|
|GND|GND|
|RXD|RXD|
|TXD|TXD|

*Note: "TXD" on the board goes to "TXD" on the CP2102, and "RXD" on the board goes to "RXD" on the CP2102.*

![soldering_gif](https://github.com/TimHanewich/fullstackflight-site/releases/download/8781f7f3/solder_cp2102.gif)

![Build photo 20](https://github.com/TimHanewich/fullstackflight-site/releases/download/ebda2251/EnQSnZr.png)

After soldering the wires to the CP2102, slip the heat shrink tubing over each where the wire meets the pin.

![Build photo 21](https://github.com/TimHanewich/fullstackflight-site/releases/download/ebda2251/FwpDmkK.png)

And then use a lighter to apply heat, shrinking the tubing.

![lighter to shrink gif](https://github.com/TimHanewich/fullstackflight-site/releases/download/8f4b21d2/lighter.gif)

You can use some small 4-inch zip ties to hold the wires together, organizing them.

![using zip ties gif](https://github.com/TimHanewich/fullstackflight-site/releases/download/4ca2cfe2/zip_ties.gif)

## Mount the Board and Antenna

At this point you can **screw the carrier board to the 3D printed frame** using four M2 screws.

Attach the u.FL to SMA 6-inch cable to the HC-12. Thread the SMA port through the top of the 3D-printed antenna base, using the screw from the package to secure it to the base. Then use the three M3 screws to secure the 3D-printed antenna base to the platform.

![Build photo 23](https://github.com/TimHanewich/fullstackflight-site/releases/download/ebda2251/B3Utei3.png)

## Flash the Transceiver Firmware

Brilliant! Now you can use a USB cable to plug in the Pico to your computer, preparing to flash the transceiver platform firmware to it.

![Build photo 24](https://github.com/TimHanewich/fullstackflight-site/releases/download/ebda2251/JwQ6zdz.png)

We'll use Thonny to flash its firmware code to it. Thonny is a lightweight IDE that provides the helpful capability of interfacing with a MicroPython-connected device to send code files to it. 

Before you move on to the next step, you will need to ensure you have done three things:
1. Flash MicroPython to your Raspberry Pi Pico. Follow [the steps here](https://www.raspberrypi.com/documentation/microcontrollers/micropython.html) for the particular pico you have to do that.
2. Install Thonny from [here](https://thonny.org/).
3. Save [these two files](https://github.com/TimHanewich/centauri/tree/master/components/transmitter/transceiver/src) (`main.py` and `HC12.py`) to your machine. This is the code that will be loaded onto the pico. The easiest way is a `git clone` of the repo itself, but you can also copy + paste the contents of both to a `main.py` and `HC12.py` file you made on your computer if that is easier.

With Thonny open, go to **Tools > Interpreter Dropdown** and select the item that has something like "Board CDC" in it. You'll see something like this on Windows, likely something different on a Linux device. If you are *not* seeing a "Board CDC" device listed, but your pico *is* USB-connected, it is potentially because you have not yet flashed MicroPython to your Pico; see step 1 in the list above.

With the board connected, navigate to the folder that contains the `main.py` and `HC12.py` files from step 3 above. Select both (hold down Ctrl), right click, and click "Upload to /". This will send both over to the Pico. Once completed, you should see them appear in the bottom left pane that shows what code files are onboard the pico.

![thonny flash](https://github.com/TimHanewich/fullstackflight-site/releases/download/bf4075b4/thonny_trimmed.gif)

Great, now the Centauri Transceiver code is onboard the pico ready to go! `main.py` will fire right away as soon as the pico gains power in the future. 

## Connect and Test the Hardware

Next, we're ready to boot it up and use it! Plug the CP2102 USB into your computer.

![plug in](https://github.com/TimHanewich/fullstackflight-site/releases/download/6bd65d1d/plug_in.gif)

Upon receiving power, the pico on the Transceiver Platform will use its onboard LED to indicate status:
- **Solid**: it is operating correctly.
- **Pulsing**: this is its error pattern, indicating something went wrong.

If you see pulsing LED, troubleshoot the issue. The good news is the pico *is* receiving power and the onboard code *is* running. Ensure both code files (`main.py` *and* `HC12.py` are onboard). If `HC12.py` is not loaded as well, this error may happen. Alternatively, I've seen this error happening in my own experiences due to the HC12 either not being connected or not responding to a configuration request by the pico (adjusting its settings). Ensure all header pins of both the pico and the HC12 are soldered correctly and no shorts exist.

With a confirmed solid LED, screw in your 433 MHz antenna!

![antenna](https://github.com/TimHanewich/fullstackflight-site/releases/download/36b72f6e/screw_in.gif)

Note: you may find that, even without an antenna, the transceiver platform will still operate and send out/receive data within a short range. This may be fine for testing, but I do not recommend operating it without an antenna. Radio transmitters without an antenna are known to fry when an antenna is not present as the energy being exerted is not being channeled by an antenna. The HC12 operates at low power and is rather durable, but I still recommend always screwing in an antenna when operating just to extend the life of the HC12.

And now, plug in your USB-connected gamepad! I recommend using an [Xbox controller](https://amzn.to/4wUxGlE) like I have here, though you may be able to use another gamepad you have laying around, though I can't confirm as I haven't tested each one.

![plug in xbox](https://github.com/TimHanewich/fullstackflight-site/releases/download/7454c3f1/xbox_plug_in.gif)

Great! Now the necessary hardware is plugged in to the computer that will be running the Centauri Transmitter program: the Transceiver Platform, allowing it to communicate over the 433 MHz radio band with the Centauri Quadcopter, and the gamepad, allowing the pilot to input their control commands.

## Set Up the Transmitter Software

Now we can move on to *running* the Centauri Transmitter program on the laptop. First step is to get the Centauri Transmitter program code (Python-based) on your machine! Assuming you have [git](https://git-scm.com/) installed, you can simply run `git clone https://github.com/TimHanewich/centauri` to copy down the full Centauri code repo to your machine.

![git clone](https://github.com/TimHanewich/fullstackflight-site/releases/download/b16c18b1/git_clone.gif)

If you do *not* have git installed (and don't want to install it), no worries; you can grab the full repository manually by visiting [the repo on GitHub](https://github.com/TimHanewich/centauri), clicking the green "Code" button, and clicking "Download ZIP".

![manual](https://github.com/TimHanewich/fullstackflight-site/releases/download/ebda2251/uUJR1nD.png)

With the repo cloned, navigate (using `cd` command) to the Transmitter's source code folder by running `cd centauri/components/transmitter/PC/src/`

![navigate](https://github.com/TimHanewich/fullstackflight-site/releases/download/1ccd2636/cd.gif)

For the next step, you will need to have Python installed. Python is so common it very well may already be installed, but if not, [install Python](https://www.python.org/downloads/).

Create a new *python virtual environment* in which all necessary code libraries to run the Centauri Transmitter will be added (there are only a handful) by running `python3 -m venv myvenv`. 

What does this command do? It runs Python's `venv` module (virtual environment management) and creates a new virtual environment named `myvenv` in the folder you are in right now. You are welcome to name the virtual environment anything else, but note your commands in the following steps must be adjusted to use this new name instead of `myvenv`. This command may take a moment.

![venv](https://github.com/TimHanewich/fullstackflight-site/releases/download/ad7d4157/venv.gif)

Next, we will *activate* the new virtual environment so we can install the necessary packages into it. 
- **On Linux** (I am using in these gifs): run `source myvenv/bin/activate`
- **On Windows**: run `myvenv\Scripts\activate` (works on Command Prompt and PowerShell)

Like is shown in the example below, once activated, you should see the name of your virtual environment in parentheses at the start of the line.

Next, run `python3 -m pip install -r requirements.txt`. What does this do? It tells python's package manager module, `pip`, to install code packages, telling it to grab the list of code packages needed from the `requirements.txt` that is part of the Centauri repo!

![venv_install](https://github.com/TimHanewich/fullstackflight-site/releases/download/aff9f809/install.gif)

Installing necessary packages may take a moment or two. After it completes, simply run `deactivate` to *deactivate* (step out of) your virtual environment:

![deactivate](https://github.com/TimHanewich/fullstackflight-site/releases/download/ebda2251/5mO2ha7.png)

## Run the Transmitter

**Now we are ready to run the Centauri Transmitter program**! Run the Transmitter program's `main.py` script *through* the virtual environment.

- **On Linux (my example)**: run `sudo myvenv/bin/python3 main.py`. (root permissions are necessary due to the `keyboard` module used to detect keyboard input)
- **On Windows**: run `myvenv\Scripts\python main.py`.

The Centauri Transmitter program will boot up, run a CPU benchmark test, set up controller integration, validate the Centauri Transceiver platform is USB-connected and operational, and then wait for your input to continue once all checks have passed.

![run](https://github.com/TimHanewich/fullstackflight-site/releases/download/6c9e8f2b/run.gif)

Simply press enter on your keyboard to continue. You will be brought to the main page, the *Centauri Control* page. This is the dashboard-like interface that is used to fly the Centauri quadcopter. It depicts information from various sources:

![dashboard](https://github.com/TimHanewich/fullstackflight-site/releases/download/ebda2251/kBvlO2i.png)

- **System Info**: information about system uptime, number of radio communication packets sent and received, etc.
- **Control Input**: the control input the pilot is applying via the USB-connected gamepad. Push the sticks around and move right trigger (RT) and you should see these change. *Note: as of the time of this writing, only "Rate" mode is supported, switching to "Angle" mode is not supported and does not change the flight characteristics of the quadcopter.*
- **Drone Status**: information received from the quadcopter via its status packets it sends out while unarmed (not flying). Its battery voltage (which is then inferred into a State of Charge % below based on a 4S pack and estimate of remaining flight time), gyroscope body rates, and an estimate of pitch angle and roll angle.
- **Drone Messages**: list of text messages the quadcopter has sent out via its "Special Packet". During various parts of operation, the quadcopter may send out some simple text messages to share its status; more on that later.

## Connect the Quadcopter

Now, with our Transmitter program up and running and ready to communicate with and show messages from the quadcopter, boot up your Centauri Quadcopter! Plug in the battery. I *highly* recommend leaving your props off the first time you do this, just for safety purposes while you learn how to use this program for the first time. Within a few seconds, you should see text messages from the quadcopter begin rolling in as the quad relays its status during its boot sequence:

![boot_quad](https://github.com/TimHanewich/fullstackflight-site/releases/download/bee50a73/boot_quad.gif)

In the above messages shown from the quadcopter:
- *HC12 OK* = the HC12 is confirmed to be connected, is communicating, and configuring it was successful. Communication is now good to go.
- *IMU CON* = the onboard IMU (MPU-6050) is confirmed to be connected, communication with it is working.
- *IMU SET* = the onboard IMU has been configured and confirmed its configuration settings were successful.
- *IMU Cal...* = IMU calibration is about to take place. You will see this message appear just before the quadcopter begins a 3-second calibration of the IMU, observing its resting values to estimate bias. **VERY IMPORTANT: DO NOT touch your quadcopter during this. Leave it on the ground, untouched, and completely still**.
- *IMU Calib OK* = IMU calibration complete.
- *READY* = the quadcopter boot sequence is complete, it is now operational and ready to go!

If you see most of these commands but not all (or some are broken), no need to worry. Sometimes one may be missed by the transceiver platform if it arrived during its own transmission of a disarm control packet for example.

After seeing these commands come through, you then should begin seeing the data in the **Drone Status** column being populated. The Transmitter Program is now receiving data from the quadcopter, unpacking it, and displaying it here in the dashboard. Excellent!

## Configure Transmitter Settings

Now, before we attempt a flight there are *Transmitter-side* settings that must be configured and *Quadcopter-side* settings that must be configured.

First, we'll adjust the Transmitter-side settings. Press **S** on your keyboard to open the settings menu. The settings menu page will ask you which settings you want to configure. Enter **1** to update Transmitter Settings.

It will print the current transmitter-side settings: the throttle settings and battery settings.
- **Throttle Settings**: you can use this to constrain the *actual* transmitted throttle within a specific range, proportionally calculated based on the throttle you apply on the gamepad. For example, you pressing the throttle trigger in 100% can be inferred as only 60% throttle sent out by the transmitter.
- **Battery Settings**: you can enter in info about the battery onboard the Centauri Quadcopter that is later used by the Transmitter dashboard to estimate the state of charge (as a percentage) of the battery and flight time remaining based on known power draw. This is only informational and does not impact flight dynamics at all.

Before you fly, we must update the Throttle settings. The default throttle settings are a minimum throttle of 8% (it will idle at 8% throttle with no throttle input when armed) and maximum of 25% (if you press the throttle in at 100%, it will really only broadcast a maximum of 25% throttle). 8% is roughly the minimum throttle to actually get the motors to spin (anything below may not be enough to even spin them), while 25% is not even enough to lift off given the quadcopter's weight. This 8-25% range is the default just for safety reasons, allowing you to verify that the motors *do* spin and verify you see them spin faster when applying more throttle *without* actually seeing it take off!

When it asks you what Transmitter settings you want to change, enter **1** to update the *Throttle Settings*. It will then ask you if you want to **Load Profile** or **Set Values**. Enter **1** again to load the profile I have found works best for Centauri: **idle throttle of 20%** and **max throttle of 60%**. Alternatively, you can enter **2** to enter in your own minimum and maximum range, if for example your quadcopter build is particularly light or heavy, thus needing a higher/lower max throttle.

*Why would you not want to unlock 100% throttle?* It is a good question! I find restricting the maximum throttle is best for a few reasons. For one, with a 20-60% throttle range, the *takeoff throttle* needed to actually take off I have found is somewhere around the halfway point, ~45% throttle. Additionally, a 60% throttle with the 2,200 mAh 4S batteries I use is *plenty* of top end performance without making the quadcopter too sensitive to throttle input and thus tough to fly. Obviously, if you have more weight onboard (e.g. a larger battery), you may be best served by raising that to say 80%, or even 100%, but do so at your own risk.

**IMPORTANT**: I highly recommend using the throttle settings profile. If you do enter in your own throttle range, double-check your work. A mistake can be catastrophic; e.g. entering in a minimum throttle setting too high that itself causes the quadcopter to ascend!

After you either load the throttle profile or enter in your own throttle range settings, you should see it print back out the settings again, this time with the updated range. Continuously select "Return" out of the options to return back until you reach the *Centauri Control* page again.

The example below shows this throttle range setting process:

![throttle_settings](https://github.com/TimHanewich/fullstackflight-site/releases/download/5bd47302/throttle_settings.gif)

## Configure Quadcopter Settings

Next, we will move on to configuring the quadcopter-side settings, primarily consisting of the **PID gains**! "PID gains" are basically a set of weights the quadcopter applies to internal math that helps it determine how to adjust motor thrust to control its rotation rates. If you'd like to learn more about PID gains, visit [the write up about the Centauri Flight Controller](../chapter5) where I go into depth explaining this!

Press **S** from the main page to open settings again. Enter **2** to select **Drone Settings**. Similarly to the throttle settings, you now have the option of loading a PID rate profile *or* entering in *your own* PID gains. Enter **1** to **Load PID Rate Profile**, loading in a pre-saved profile of PID gains I have found to be near-ideal to optimal flight on Centauri. 

*Note: entering in your own PID rates is only recommended to advanced users that know what they're doing when it comes to PID tuning. PID tuning (refining PID values) is very challenging and also potentially dangerous. I highly recommend using my pre-tested and validated PID rates that I have confirmed work well on the Centauri platform, as long as your quadcopter (mostly) build matches the stock build without any wild changes in weight distribution.*

After you enter **1** to load in the PID rate profile, you will see it re-print the PID settings it is now configured with. At this point, these PID settings have *not* made it over to the quadcopter yet - they're ready to be sent out to it! Next, enter in **4** to send these PID settings over to the quadcopter.

You will see the Transmitter program make an attempt to send over a **Settings Update Packet** to the quadcopter with these PID rates. It will send them out, wait a few moments, and then check if the Centauri quadcopter *sent back* a confirmation it has received those PID rates and is now using them. Usually this works on the first attempt, but sometimes it won't in the case of the quadcopter transmitting a status packet at this exact moment. If it does not work the first time, it will retry nine more times before giving up and reporting back it hasn't worked. Otherwise, it will confirm the PID settings were sent successfully and the quadcopter confirmed receipt!

Press enter to continue, then select "Return" from the dialogs until you are returned back to the main *Centauri Control* page.

The example below shows the PID-flashing process.

![pid_settings](https://github.com/TimHanewich/fullstackflight-site/releases/download/5c66e7b9/pid_settings.gif)

## Check Controller Inputs

And now, one last safety check! Before arming your quadcopter (do *not* press "A" on the gamepad yet, as that will arm it), move around the left stick, the right stick, and the right trigger.

The graphic from [the Centauri Flight Simulator](../../simulator) below shows the basic control scheme

![controller](https://github.com/TimHanewich/fullstackflight-site/releases/download/a2931d18/xbox.png)

- **Left Stick X axis**: roll adjustment
- **Left Stick Y axis**: pitch adjustment
- **Right Stick X axis**: yaw adjustment
- **Right Trigger**: throttle
- **A**: arm
- **B**: disarm

Move the **left stick**, **right stick**, and **right trigger** around, observing the read inputs of the controller change in the dashboard, confirming the Transmitter program is reading your inputs correctly.

![check_controller](https://github.com/TimHanewich/fullstackflight-site/releases/download/944cf879/check_controller.gif)

## Practice and Fly!

Once you verify your controller inputs are being read correctly, we are now ready to take off for the first time...

**IMPORTANT! Before flying your Centauri quadcopter in real life, I HIGHLY recommend first practicing on the Centauri Flight Simulator to get a feel for what it is like to control Centauri.** The flight simulator feels *extremely accurate* to what it is like flying the real thing in real life and will allow you to understand how to control a rate-controlled quadcopter like Centauri using the gamepad. 

Visit [the Centauri Flight Simulator](../../simulator) to practice before flying - all you have to do is plug in your gamepad!

![sim_example](https://github.com/TimHanewich/fullstackflight-site/releases/download/94fd3929/simulator_demo.gif)

Now, with your expert pilot skills trained in the simulator and the Centauri Transmitter and Centauri Quadcopter configured, you are ready to arm your quadcopter and take flight! (unless you are first testing with props off)

Press **A** on your gamepad to arm your quadcopter. You will see under "Control Input" on the dashboard, it turn to "ARMED" in blue and the Throttle, Pitch, Roll, and Yaw inputs to also turn to blue.

Your quadcopter is now armed. The Transmitter program is now sending out an updated control packet (via the Transceiver platform) at a rate of twenty times per second, encoding your gamepad inputs into a control packet. Without applying any throttle via the gamepad's right trigger, you should see the quadcopter's motors at an idle speed, the *minimum throttle* configured in the throttle settings. Gently apply some throttle and you should see the motors spin up faster in real time. 

If you have props on, as you apply more and more throttle you should see the quadcopter eventually take off! From there, it should feel exactly as it does in the simulator. 😊

When you finish your flight, fly your quadcopter somewhere low to the ground, above a soft area such as a low grassy patch or a towel. With it ~6-12 inches above the ground, hovering, press **B** on your gamepad to cut the power; this will instantly turn your Transmitter program from "armed" mode to "unarmed" mode, which will immediately begin sending out a "0% throttle" packet over and over at a rate of two packets per second, telling the quadcopter to cut power. Your quadcopter's motors will stop spinning and it will fall to the ground - as long as you were hovering just over the ground, a small fall and bump should be fine!

The onboard video below shows one of my end-to-end flights!

https://www.youtube.com/watch?v=_sjE6yqf4HU

After your flight is over and you are done flying, first unplug the Centauri Quadcopter's battery, cutting power. Approach it carefully with safety precautions (glasses/goggles) and gloves and then unplug its power.

And finally, to close out of the Transmitter program running on your computer, simply enter `Ctrl + C` on your keyboard to kill the Python program:

![close](https://github.com/TimHanewich/fullstackflight-site/releases/download/90317d8c/close.gif)