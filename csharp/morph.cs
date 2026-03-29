using System;
using System.Runtime.InteropServices;
using System.Collections.Generic;

namespace Funesterie.Morphing
{
    [StructLayout(LayoutKind.Sequential, Pack = 1)]
    public struct morph
    {
        public byte tt;
        public byte d1;
        public byte d2;
        public byte d3;

        public morph(byte tt, byte d1, byte d2, byte d3)
        {
            this.tt = tt;
            this.d1 = d1;
            this.d2 = d2;
            this.d3 = d3;
        }

        // Int24
        public static morph FromInt(int value, byte subtype = 0)
        {
            byte tt = (byte)((0b00 << 6) | (subtype & 0b0011_1111));
            return new morph(
                tt,
                (byte)((value >> 16) & 0xFF),
                (byte)((value >> 8) & 0xFF),
                (byte)(value & 0xFF)
            );
        }
        public int AsInt()
        {
            return (d1 << 16) | (d2 << 8) | d3;
        }

        // Flag
        public static morph FromFlag(bool flag, byte subtype = 0)
        {
            byte tt = (byte)((0b10 << 6) | (subtype & 0b0011_1111));
            return new morph(tt, 0, 0, (byte)(flag ? 1 : 0));
        }
        public bool AsFlag()
        {
            return d3 != 0;
        }

        // FloatQ (quantized float)
        public static morph FromFloat(float value, byte subtype = 0)
        {
            int quant = (int)(value * 65536.0f) & 0xFFFFFF;
            byte tt = (byte)((0b01 << 6) | (subtype & 0b0011_1111));
            return new morph(
                tt,
                (byte)((quant >> 16) & 0xFF),
                (byte)((quant >> 8) & 0xFF),
                (byte)(quant & 0xFF)
            );
        }
        public float AsFloat()
        {
            int quant = (d1 << 16) | (d2 << 8) | d3;
            return quant / 65536.0f;
        }

        // RefTable (Enigma)
        public static Dictionary<int, object[]> MorphRefSpaces = new Dictionary<int, object[]>()
        {
            { 0, new object[0] }, // Global
            { 1, new object[0] }, // QFlush
            { 2, new object[0] }, // Spyder
            { 3, new object[0] }, // A11
            { 4, new object[0] }, // Nossen
            { 5, new object[0] }, // Five
            { 6, new object[0] }, // Six
            { 7, new object[0] }, // Enigma
        };

        public static morph ToRef(object value, int space = 0, byte localTag = 0)
        {
            var table = MorphRefSpaces[space];
            Array.Resize(ref table, table.Length + 1);
            table[table.Length - 1] = value;
            MorphRefSpaces[space] = table;
            int index = table.Length - 1;
            byte subtype = (byte)(((space & 0b00000111) << 3) | (localTag & 0b00000111));
            byte tt = (byte)((0b11 << 6) | (subtype & 0b0011_1111));
            return new morph(tt, (byte)((index >> 16) & 0xFF), (byte)((index >> 8) & 0xFF), (byte)(index & 0xFF));
        }
        public object Deref()
        {
            int subtype = tt & 0b0011_1111;
            int space = (subtype >> 3) & 0b00000111;
            int index = (d1 << 16) | (d2 << 8) | d3;
            var table = MorphRefSpaces[space];
            if (index < table.Length)
                return table[index];
            return null;
        }

        // Porygon support
        public struct PorygonShard
        {
            public int id;
            public morph shard;
        }
        public struct Porygon
        {
            public int layoutId;
            public PorygonShard[] shards;
        }
        public static Porygon BuildPorygonFromObject(object value, int layoutId = 0)
        {
            var m = ToRef(value, 7, 1); // Enigma space, localTag=1
            return new Porygon
            {
                layoutId = layoutId,
                shards = new[] { new PorygonShard { id = 0, shard = m } }
            };
        }
        public static object ResolvePorygon(Porygon p)
        {
            if (p.shards.Length == 0) return null;
            return p.shards[0].shard.Deref();
        }
    }
}
