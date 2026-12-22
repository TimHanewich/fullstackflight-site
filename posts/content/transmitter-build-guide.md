---
id: transmitter-build-guide
title: 'Centauri Transmitter Build Guide'
description: 'A step-by-step guide for building and using the Centauri Transmitter'
---

# Centauri Transmitter: Build Guide

## Acquire the Parts
Acquire the necessary Centauri Transmitter Kit from the shop, as this kit contains everything you will need to put together the *Transmitter Platform* that will be USB-attached to your computer, acting as the control interface that the pilot uses to communicate with your *Centauri Quadcopter*.

We'll start with the Transmitter Carrier Board, the "secret ingredient" in the Transmitter:

![PCB](https://i.imgur.com/qVmFbOf.jpeg)

This printed circuit board completes all necessary connections between the electrical components required in this transmitter platform.

Be sure to also print the custom-designed frame for the Transmitter Carrier Board as well, shown below. You can find the `.stl` files for this [on Thingiverse]().

![3d print](https://i.imgur.com/WMfH8Ed.jpeg)

## Solder the Pico on
Step by step, we'll solder each electrical component onto the carrier board, starting first with the Raspberry Pi Pico, the "brain" of this transmitter platform. We'll do so by first soldering **male header pins** into the carrier board.

Place your carrier board in a pair of helping hands, held like so:

![helping hands](https://i.imgur.com/jJtKxwx.jpeg)

Take a strip of 20 male header pins and place them on one side of the carrier board's pico footprint, shown below:

![header pins](https://i.imgur.com/6Yc3cPV.jpeg)

To solder these header pins in, we will have to access *the back side* of the carrier board. So, flip the carrier board over, securing it with one helping hand and holding the header pins with the other, shown here:

![flipped](https://i.imgur.com/clq3zch.jpeg)

![flipped2](https://i.imgur.com/dSw76yh.png)

As you can see in the photo above, the exposed bottoms of the pins are is where we will use our soldering iron to apply a bit of solder, completing each pins electrical connection with the board's pad it is inserted in. However, we do *not* want to do these all at once right now! *First*, we will do *only one*. The reason for this is because we want the ability to re-heat that solder on that one pin as we *readjust* the exact positioning of the first header pin strip.

![only one](https://i.imgur.com/jacIYvw.png)

Once you have soldered that one down with the header pins aligned how you want, now go ahead and solder the remainder of the pins on the underside!

![solder_remainder](https://i.imgur.com/lYkXup4.png)

And now, repeat this within another 20-pin strip on the other side as well:

First, placing it using helping hands.

![Build photo 1](https://i.imgur.com/V6wOmjJ.png)

And then soldering all 20 pins down once satisfied with the alignment.

![Build photo 2](https://i.imgur.com/rtH5gEL.png)

Now, with all necessary header pins soldered to the board, slide your Raspberry Pi Pico onto the pins. If there is a minor misalignment, it will be challenging to slide it over. You can gently use pliers to bend the header pins into place necessary for the pico to slip on with relative ease.

![Build photo 3](https://i.imgur.com/n3J5sXv.png)

![gif of soldering the top of the pico too]()

With the Pico now soldered on, we can move onto soldering the HC-12, the radio communication module. Similarly to how you soldered the header pins of the pico to the board, break off a short strip of 5 header pins and solder them under the HC-12 like so. Alternatively, you can also directly solder the strip of 5 mins to the carrier board and slip the HC-12 over it like you did with the pico. I had this HC-12 pre-soldered sitting around so did it this way!

![Build photo 4](https://i.imgur.com/uTEaVUh.png)

![Build photo 5](https://i.imgur.com/DlIByR6.png)

![Build photo 7](https://i.imgur.com/4hXArm7.png)

And now we will move on to soldering the first capacitor: the 100 uF capacitor. The circular footprint on the carrier board marks the location it should be soldered to. The photo below depicts which leg belongs in which hole. As you can see, the long leg of the capacitor (the positive leg) belongs in the positive hole while the short leg (negative) belongs in the negative hole.

![Build photo 8](https://i.imgur.com/SG6acHu.png)

After placing it in, solder it to the carrier board on the underside. I am using helping hands here to hold the two legs taught against the board. 

![Build photo 9](https://i.imgur.com/VTQBPzb.png)

Be sure to trim the long legs of the capacitor with scissors after soldering it down (also depicted in a photo further down).

Now the large capacitor is soldered down!

![Build photo 10](https://i.imgur.com/bLPPKdn.png)

Now you can move on to the 0.1 uF capacitor, the smaller ceramic capacitor. Follow a very similar process - **however**, note the smaller capacitor does *not* have a positive/negative leg. It is not polarized and thus it does not matter which leg you use in either hole.

![Build photo 12](https://i.imgur.com/JD5Sx6b.png)

Similarly with the large capacitor, trim the excess length of the legs after soldering it down:

![Build photo 13](https://i.imgur.com/9bx2mmr.png)

Follow a very similar process for the ferrite bead! The image below shows the soldering on the underside as well as the legs that need to be trimmed.

![Build photo 14](https://i.imgur.com/xVHc2E6.png)

Nice work! Now all electrical components are soldered to the board.

Next, we will solder in the communication connection wires that allow the PC (via USB) to communicate with this platform. You can see in the photo below, there are four remaining pads that will be soldered directly to the CP2102's pins.

![Build photo 16](https://i.imgur.com/Vcf1ile.png)

For now, you can solder down 4 placeholder wires, each being of ~12 inches or so in length.

![Build photo 17](https://i.imgur.com/ODe3riV.png)

And like before, it is very important to trim the excess length under the board; otherwise you risk a short!

![Build photo 18](https://i.imgur.com/pgouCcE.png)

With the placeholder wires solderd to the board, get out your CP2102!

![Build photo 19](https://i.imgur.com/jC7q36H.png)

**Before moving on**, slip a short bit of heat shrink tubing over each placeholder wire. You must do this now as you will not be able to once you solder the placeholder wires to the pins in the next step!

Solder each placeholder wire to the appropriate pin on the CP2102.

|Carrier Board Pad|CP2102|
|-|-|
|+5V|+5V|
|GND|GND|
|RXD|RXD|
|TXD|TXD|

*Note: "TXD" on the board goes to "TXD" on the CP2102, and "RXD" on the board goes to "RXD" on the CP2102.*

![Build photo 20](https://i.imgur.com/EnQSnZr.png)

After soldering the wires to the CP2102, slip the heat shrink tubing over each where the wire meets the pin.

![Build photo 21](https://i.imgur.com/FwpDmkK.png)

And then use a lighter to apply heat, shrinking the tubing.

![lighter to shrink gif]()

You can use some small 4-inch zip ties to hold the wires together, organizing them.

![using zip ties gif]()

At this point you can **screw the carrier board to the 3D printed frame** using four M2 screws.

Attach the u.FL to SMA 6-inch cable to the HC-12. Thread the SMA port through the top of of the 3D-printed antenna base, using the screw from the package to secure it to the base. Then use the three M3 screws to secure the 3D-printed antenna base to the platform.

![Build photo 23](https://i.imgur.com/B3Utei3.png)

Brilliant! Now you can use a USB cable to plug in the Pico to your computer, preparing to flash the transceiver platform firmware to it.

![Build photo 24](https://i.imgur.com/JwQ6zdz.png)