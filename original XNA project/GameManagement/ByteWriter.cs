using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;

namespace GameManagement
{
    public class ByteWriter
    {
        List<byte> bytes = new List<byte>();
        public ByteWriter()
        {
        }

        public void Write(int i)
        {
            byte newbyte = (byte)i;
            if (i == -1)
                newbyte = byte.MaxValue;
            bytes.Add(newbyte);
        }
        public string GetString()
        {
            StringBuilder s = new StringBuilder();
            int[] b = shrink(bytes.ToArray());
            for (int i = 0; i < b.Length; i++)
            {
                char c = (char)(255 + b[i]);
                if (char.IsControl(c)) throw new Exception("Control characters cannot be written to strings because of XML related errors");
                s.Append((char)(255 + b[i]));
            }
            return s.ToString();
        }
        int[] shrink(byte[] bytes)
        {
            List<int> result = new List<int>();
            int counter = 0;
            while (counter < bytes.Length)
            {
                byte current = bytes[counter];
                int amount = 1;
                while (counter < bytes.Length)
                {
                    counter++;
                    if (counter < bytes.Length)
                        if (bytes[counter] == current)
                            amount++;
                        else break;
                    else break;
                }
                result.Add(amount);
                result.Add(current);
            }
            return result.ToArray();
        }
    }
    public class ByteReader
    {
        byte[] bytes;
        int readCounter;
        public ByteReader(string gibberish)
        {
            char[] c = gibberish.ToCharArray();
            int length = 0;
            for (int i = 0; i < c.Length; i += 2)
                length += (int)c[i] - 255;
            bytes = new byte[length];

            int fillcounter = 0;
            for (int i = 1; i < c.Length; i += 2)
            {
                int amount = (int)c[i-1] - 255;
                byte currentbit = (byte)((int)c[i] - 255);
                for (int j = 0; j < amount; j++)
                {
                    bytes[fillcounter] = currentbit;
                    fillcounter++;
                }
            }
        }
        public int ReadByte()
        {
            if (readCounter >= bytes.Length) return -1;
            readCounter++;
            if (bytes[readCounter - 1] >= byte.MaxValue) return -1;
            return bytes[readCounter - 1];
        }
    }
}
