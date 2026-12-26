/* qrcode-generator, (c) Kazuhiko Arase, licence MIT */
//---------------------------------------------------------------------
//
// QR Code Generator for JavaScript
//
// Copyright (c) 2009 Kazuhiko Arase
//
// URL: http://www.d-project.com/
//
// Licensed under the MIT license:
//  http://www.opensource.org/licenses/mit-license.php
//
// The word 'QR Code' is registered trademark of
// DENSO WAVE INCORPORATED
//  http://www.denso-wave.com/qrcode/faqpatent-e.html
//
//---------------------------------------------------------------------

var qrcode = function() {

  //---------------------------------------------------------------------
  // qrcode
  //---------------------------------------------------------------------

  /**
   * qrcode
   * @param typeNumber 1 to 40
   * @param errorCorrectionLevel 'L','M','Q','H'
   */
  var qrcode = function(typeNumber, errorCorrectionLevel) {

    var PAD0 = 0xEC;
    var PAD1 = 0x11;

    var _typeNumber = typeNumber;
    var _errorCorrectionLevel = QRErrorCorrectionLevel[errorCorrectionLevel];
    var _modules = null;
    var _moduleCount = 0;
    var _dataCache = null;
    var _dataList = [];

    var _this = {};

    var makeImpl = function(test, maskPattern) {

      _moduleCount = _typeNumber * 4 + 17;
      _modules = function(moduleCount) {
        var modules = new Array(moduleCount);
        for (var row = 0; row < moduleCount; row += 1) {
          modules[row] = new Array(moduleCount);
          for (var col = 0; col < moduleCount; col += 1) {
            modules[row][col] = null;
          }
        }
        return modules;
      }(_moduleCount);

      setupPositionProbePattern(0, 0);
      setupPositionProbePattern(_moduleCount - 7, 0);
      setupPositionProbePattern(0, _moduleCount - 7);
      setupPositionAdjustPattern();
      setupTimingPattern();
      setupTypeInfo(test, maskPattern);

      if (_typeNumber >= 7) {
        setupTypeNumber(test);
      }

      if (_dataCache == null) {
        _dataCache = createData(_typeNumber, _errorCorrectionLevel, _dataList);
      }

      mapData(_dataCache, maskPattern);
    };

    var setupPositionProbePattern = function(row, col) {

      for (var r = -1; r <= 7; r += 1) {

        if (row + r <= -1 || _moduleCount <= row + r) continue;

        for (var c = -1; c <= 7; c += 1) {

          if (col + c <= -1 || _moduleCount <= col + c) continue;

          if ( (0 <= r && r <= 6 && (c == 0 || c == 6) )
              || (0 <= c && c <= 6 && (r == 0 || r == 6) )
              || (2 <= r && r <= 4 && 2 <= c && c <= 4) ) {
            _modules[row + r][col + c] = true;
          } else {
            _modules[row + r][col + c] = false;
          }
        }
      }
    };

    var getBestMaskPattern = function() {

      var minLostPoint = 0;
      var pattern = 0;

      for (var i = 0; i < 8; i += 1) {

        makeImpl(true, i);

        var lostPoint = QRUtil.getLostPoint(_this);

        if (i == 0 || minLostPoint > lostPoint) {
          minLostPoint = lostPoint;
          pattern = i;
        }
      }

      return pattern;
    };

    var setupTimingPattern = function() {

      for (var r = 8; r < _moduleCount - 8; r += 1) {
        if (_modules[r][6] != null) {
          continue;
        }
        _modules[r][6] = (r % 2 == 0);
      }

      for (var c = 8; c < _moduleCount - 8; c += 1) {
        if (_modules[6][c] != null) {
          continue;
        }
        _modules[6][c] = (c % 2 == 0);
      }
    };

    var setupPositionAdjustPattern = function() {

      var pos = QRUtil.getPatternPosition(_typeNumber);

      for (var i = 0; i < pos.length; i += 1) {

        for (var j = 0; j < pos.length; j += 1) {

          var row = pos[i];
          var col = pos[j];

          if (_modules[row][col] != null) {
            continue;
          }

          for (var r = -2; r <= 2; r += 1) {

            for (var c = -2; c <= 2; c += 1) {

              if (r == -2 || r == 2 || c == -2 || c == 2
                  || (r == 0 && c == 0) ) {
                _modules[row + r][col + c] = true;
              } else {
                _modules[row + r][col + c] = false;
              }
            }
          }
        }
      }
    };

    var setupTypeNumber = function(test) {

      var bits = QRUtil.getBCHTypeNumber(_typeNumber);

      for (var i = 0; i < 18; i += 1) {
        var mod = (!test && ( (bits >> i) & 1) == 1);
        _modules[Math.floor(i / 3)][i % 3 + _moduleCount - 8 - 3] = mod;
      }

      for (var i = 0; i < 18; i += 1) {
        var mod = (!test && ( (bits >> i) & 1) == 1);
        _modules[i % 3 + _moduleCount - 8 - 3][Math.floor(i / 3)] = mod;
      }
    };

    var setupTypeInfo = function(test, maskPattern) {

      var data = (_errorCorrectionLevel << 3) | maskPattern;
      var bits = QRUtil.getBCHTypeInfo(data);

      // vertical
      for (var i = 0; i < 15; i += 1) {

        var mod = (!test && ( (bits >> i) & 1) == 1);

        if (i < 6) {
          _modules[i][8] = mod;
        } else if (i < 8) {
          _modules[i + 1][8] = mod;
        } else {
          _modules[_moduleCount - 15 + i][8] = mod;
        }
      }

      // horizontal
      for (var i = 0; i < 15; i += 1) {

        var mod = (!test && ( (bits >> i) & 1) == 1);

        if (i < 8) {
          _modules[8][_moduleCount - i - 1] = mod;
        } else if (i < 9) {
          _modules[8][15 - i - 1 + 1] = mod;
        } else {
          _modules[8][15 - i - 1] = mod;
        }
      }

      // fixed module
      _modules[_moduleCount - 8][8] = (!test);
    };

    var mapData = function(data, maskPattern) {

      var inc = -1;
      var row = _moduleCount - 1;
      var bitIndex = 7;
      var byteIndex = 0;
      var maskFunc = QRUtil.getMaskFunction(maskPattern);

      for (var col = _moduleCount - 1; col > 0; col -= 2) {

        if (col == 6) col -= 1;

        while (true) {

          for (var c = 0; c < 2; c += 1) {

            if (_modules[row][col - c] == null) {

              var dark = false;

              if (byteIndex < data.length) {
                dark = ( ( (data[byteIndex] >>> bitIndex) & 1) == 1);
              }

              var mask = maskFunc(row, col - c);

              if (mask) {
                dark = !dark;
              }

              _modules[row][col - c] = dark;
              bitIndex -= 1;

              if (bitIndex == -1) {
                byteIndex += 1;
                bitIndex = 7;
              }
            }
          }

          row += inc;

          if (row < 0 || _moduleCount <= row) {
            row -= inc;
            inc = -inc;
            break;
          }
        }
      }
    };

    var createBytes = function(buffer, rsBlocks) {

      var offset = 0;

      var maxDcCount = 0;
      var maxEcCount = 0;

      var dcdata = new Array(rsBlocks.length);
      var ecdata = new Array(rsBlocks.length);

      for (var r = 0; r < rsBlocks.length; r += 1) {

        var dcCount = rsBlocks[r].dataCount;
        var ecCount = rsBlocks[r].totalCount - dcCount;

        maxDcCount = Math.max(maxDcCount, dcCount);
        maxEcCount = Math.max(maxEcCount, ecCount);

        dcdata[r] = new Array(dcCount);

        for (var i = 0; i < dcdata[r].length; i += 1) {
          dcdata[r][i] = 0xff & buffer.getBuffer()[i + offset];
        }
        offset += dcCount;

        var rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
        var rawPoly = qrPolynomial(dcdata[r], rsPoly.getLength() - 1);

        var modPoly = rawPoly.mod(rsPoly);
        ecdata[r] = new Array(rsPoly.getLength() - 1);
        for (var i = 0; i < ecdata[r].length; i += 1) {
          var modIndex = i + modPoly.getLength() - ecdata[r].length;
          ecdata[r][i] = (modIndex >= 0)? modPoly.getAt(modIndex) : 0;
        }
      }

      var totalCodeCount = 0;
      for (var i = 0; i < rsBlocks.length; i += 1) {
        totalCodeCount += rsBlocks[i].totalCount;
      }

      var data = new Array(totalCodeCount);
      var index = 0;

      for (var i = 0; i < maxDcCount; i += 1) {
        for (var r = 0; r < rsBlocks.length; r += 1) {
          if (i < dcdata[r].length) {
            data[index] = dcdata[r][i];
            index += 1;
          }
        }
      }

      for (var i = 0; i < maxEcCount; i += 1) {
        for (var r = 0; r < rsBlocks.length; r += 1) {
          if (i < ecdata[r].length) {
            data[index] = ecdata[r][i];
            index += 1;
          }
        }
      }

      return data;
    };

    var createData = function(typeNumber, errorCorrectionLevel, dataList) {

      var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, errorCorrectionLevel);

      var buffer = qrBitBuffer();

      for (var i = 0; i < dataList.length; i += 1) {
        var data = dataList[i];
        buffer.put(data.getMode(), 4);
        buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
        data.write(buffer);
      }

      // calc num max data.
      var totalDataCount = 0;
      for (var i = 0; i < rsBlocks.length; i += 1) {
        totalDataCount += rsBlocks[i].dataCount;
      }

      if (buffer.getLengthInBits() > totalDataCount * 8) {
        throw 'code length overflow. ('
          + buffer.getLengthInBits()
          + '>'
          + totalDataCount * 8
          + ')';
      }

      // end code
      if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
        buffer.put(0, 4);
      }

      // padding
      while (buffer.getLengthInBits() % 8 != 0) {
        buffer.putBit(false);
      }

      // padding
      while (true) {

        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD0, 8);

        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD1, 8);
      }

      return createBytes(buffer, rsBlocks);
    };

    _this.addData = function(data, mode) {

      mode = mode || 'Byte';

      var newData = null;

      switch(mode) {
      case 'Numeric' :
        newData = qrNumber(data);
        break;
      case 'Alphanumeric' :
        newData = qrAlphaNum(data);
        break;
      case 'Byte' :
        newData = qr8BitByte(data);
        break;
      case 'Kanji' :
        newData = qrKanji(data);
        break;
      default :
        throw 'mode:' + mode;
      }

      _dataList.push(newData);
      _dataCache = null;
    };

    _this.isDark = function(row, col) {
      if (row < 0 || _moduleCount <= row || col < 0 || _moduleCount <= col) {
        throw row + ',' + col;
      }
      return _modules[row][col];
    };

    _this.getModuleCount = function() {
      return _moduleCount;
    };

    _this.make = function() {
      if (_typeNumber < 1) {
        var typeNumber = 1;

        for (; typeNumber < 40; typeNumber++) {
          var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, _errorCorrectionLevel);
          var buffer = qrBitBuffer();

          for (var i = 0; i < _dataList.length; i++) {
            var data = _dataList[i];
            buffer.put(data.getMode(), 4);
            buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
            data.write(buffer);
          }

          var totalDataCount = 0;
          for (var i = 0; i < rsBlocks.length; i++) {
            totalDataCount += rsBlocks[i].dataCount;
          }

          if (buffer.getLengthInBits() <= totalDataCount * 8) {
            break;
          }
        }

        _typeNumber = typeNumber;
      }

      makeImpl(false, getBestMaskPattern() );
    };

    _this.createTableTag = function(cellSize, margin) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var qrHtml = '';

      qrHtml += '<table style="';
      qrHtml += ' border-width: 0px; border-style: none;';
      qrHtml += ' border-collapse: collapse;';
      qrHtml += ' padding: 0px; margin: ' + margin + 'px;';
      qrHtml += '">';
      qrHtml += '<tbody>';

      for (var r = 0; r < _this.getModuleCount(); r += 1) {

        qrHtml += '<tr>';

        for (var c = 0; c < _this.getModuleCount(); c += 1) {
          qrHtml += '<td style="';
          qrHtml += ' border-width: 0px; border-style: none;';
          qrHtml += ' border-collapse: collapse;';
          qrHtml += ' padding: 0px; margin: 0px;';
          qrHtml += ' width: ' + cellSize + 'px;';
          qrHtml += ' height: ' + cellSize + 'px;';
          qrHtml += ' background-color: ';
          qrHtml += _this.isDark(r, c)? '#000000' : '#ffffff';
          qrHtml += ';';
          qrHtml += '"/>';
        }

        qrHtml += '</tr>';
      }

      qrHtml += '</tbody>';
      qrHtml += '</table>';

      return qrHtml;
    };

    _this.createSvgTag = function(cellSize, margin, alt, title) {

      var opts = {};
      if (typeof arguments[0] == 'object') {
        // Called by options.
        opts = arguments[0];
        // overwrite cellSize and margin.
        cellSize = opts.cellSize;
        margin = opts.margin;
        alt = opts.alt;
        title = opts.title;
      }

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      // Compose alt property surrogate
      alt = (typeof alt === 'string') ? {text: alt} : alt || {};
      alt.text = alt.text || null;
      alt.id = (alt.text) ? alt.id || 'qrcode-description' : null;

      // Compose title property surrogate
      title = (typeof title === 'string') ? {text: title} : title || {};
      title.text = title.text || null;
      title.id = (title.text) ? title.id || 'qrcode-title' : null;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var c, mc, r, mr, qrSvg='', rect;

      rect = 'l' + cellSize + ',0 0,' + cellSize +
        ' -' + cellSize + ',0 0,-' + cellSize + 'z ';

      qrSvg += '<svg version="1.1" xmlns="http://www.w3.org/2000/svg"';
      qrSvg += !opts.scalable ? ' width="' + size + 'px" height="' + size + 'px"' : '';
      qrSvg += ' viewBox="0 0 ' + size + ' ' + size + '" ';
      qrSvg += ' preserveAspectRatio="xMinYMin meet"';
      qrSvg += (title.text || alt.text) ? ' role="img" aria-labelledby="' +
          escapeXml([title.id, alt.id].join(' ').trim() ) + '"' : '';
      qrSvg += '>';
      qrSvg += (title.text) ? '<title id="' + escapeXml(title.id) + '">' +
          escapeXml(title.text) + '</title>' : '';
      qrSvg += (alt.text) ? '<description id="' + escapeXml(alt.id) + '">' +
          escapeXml(alt.text) + '</description>' : '';
      qrSvg += '<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>';
      qrSvg += '<path d="';

      for (r = 0; r < _this.getModuleCount(); r += 1) {
        mr = r * cellSize + margin;
        for (c = 0; c < _this.getModuleCount(); c += 1) {
          if (_this.isDark(r, c) ) {
            mc = c*cellSize+margin;
            qrSvg += 'M' + mc + ',' + mr + rect;
          }
        }
      }

      qrSvg += '" stroke="transparent" fill="black"/>';
      qrSvg += '</svg>';

      return qrSvg;
    };

    _this.createDataURL = function(cellSize, margin) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      return createDataURL(size, size, function(x, y) {
        if (min <= x && x < max && min <= y && y < max) {
          var c = Math.floor( (x - min) / cellSize);
          var r = Math.floor( (y - min) / cellSize);
          return _this.isDark(r, c)? 0 : 1;
        } else {
          return 1;
        }
      } );
    };

    _this.createImgTag = function(cellSize, margin, alt) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;

      var img = '';
      img += '<img';
      img += '\u0020src="';
      img += _this.createDataURL(cellSize, margin);
      img += '"';
      img += '\u0020width="';
      img += size;
      img += '"';
      img += '\u0020height="';
      img += size;
      img += '"';
      if (alt) {
        img += '\u0020alt="';
        img += escapeXml(alt);
        img += '"';
      }
      img += '/>';

      return img;
    };

    var escapeXml = function(s) {
      var escaped = '';
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charAt(i);
        switch(c) {
        case '<': escaped += '&lt;'; break;
        case '>': escaped += '&gt;'; break;
        case '&': escaped += '&amp;'; break;
        case '"': escaped += '&quot;'; break;
        default : escaped += c; break;
        }
      }
      return escaped;
    };

    var _createHalfASCII = function(margin) {
      var cellSize = 1;
      margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      var y, x, r1, r2, p;

      var blocks = {
        '██': '█',
        '█ ': '▀',
        ' █': '▄',
        '  ': ' '
      };

      var blocksLastLineNoMargin = {
        '██': '▀',
        '█ ': '▀',
        ' █': ' ',
        '  ': ' '
      };

      var ascii = '';
      for (y = 0; y < size; y += 2) {
        r1 = Math.floor((y - min) / cellSize);
        r2 = Math.floor((y + 1 - min) / cellSize);
        for (x = 0; x < size; x += 1) {
          p = '█';

          if (min <= x && x < max && min <= y && y < max && _this.isDark(r1, Math.floor((x - min) / cellSize))) {
            p = ' ';
          }

          if (min <= x && x < max && min <= y+1 && y+1 < max && _this.isDark(r2, Math.floor((x - min) / cellSize))) {
            p += ' ';
          }
          else {
            p += '█';
          }

          // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
          ascii += (margin < 1 && y+1 >= max) ? blocksLastLineNoMargin[p] : blocks[p];
        }

        ascii += '\n';
      }

      if (size % 2 && margin > 0) {
        return ascii.substring(0, ascii.length - size - 1) + Array(size+1).join('▀');
      }

      return ascii.substring(0, ascii.length-1);
    };

    _this.createASCII = function(cellSize, margin) {
      cellSize = cellSize || 1;

      if (cellSize < 2) {
        return _createHalfASCII(margin);
      }

      cellSize -= 1;
      margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      var y, x, r, p;

      var white = Array(cellSize+1).join('██');
      var black = Array(cellSize+1).join('  ');

      var ascii = '';
      var line = '';
      for (y = 0; y < size; y += 1) {
        r = Math.floor( (y - min) / cellSize);
        line = '';
        for (x = 0; x < size; x += 1) {
          p = 1;

          if (min <= x && x < max && min <= y && y < max && _this.isDark(r, Math.floor((x - min) / cellSize))) {
            p = 0;
          }

          // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
          line += p ? white : black;
        }

        for (r = 0; r < cellSize; r += 1) {
          ascii += line + '\n';
        }
      }

      return ascii.substring(0, ascii.length-1);
    };

    _this.renderTo2dContext = function(context, cellSize) {
      cellSize = cellSize || 2;
      var length = _this.getModuleCount();
      for (var row = 0; row < length; row++) {
        for (var col = 0; col < length; col++) {
          context.fillStyle = _this.isDark(row, col) ? 'black' : 'white';
          context.fillRect(col * cellSize, row * cellSize, cellSize, cellSize);
        }
      }
    }

    return _this;
  };

  //---------------------------------------------------------------------
  // qrcode.stringToBytes
  //---------------------------------------------------------------------

  qrcode.stringToBytesFuncs = {
    'default' : function(s) {
      var bytes = [];
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charCodeAt(i);
        bytes.push(c & 0xff);
      }
      return bytes;
    }
  };

  qrcode.stringToBytes = qrcode.stringToBytesFuncs['default'];

  //---------------------------------------------------------------------
  // qrcode.createStringToBytes
  //---------------------------------------------------------------------

  /**
   * @param unicodeData base64 string of byte array.
   * [16bit Unicode],[16bit Bytes], ...
   * @param numChars
   */
  qrcode.createStringToBytes = function(unicodeData, numChars) {

    // create conversion map.

    var unicodeMap = function() {

      var bin = base64DecodeInputStream(unicodeData);
      var read = function() {
        var b = bin.read();
        if (b == -1) throw 'eof';
        return b;
      };

      var count = 0;
      var unicodeMap = {};
      while (true) {
        var b0 = bin.read();
        if (b0 == -1) break;
        var b1 = read();
        var b2 = read();
        var b3 = read();
        var k = String.fromCharCode( (b0 << 8) | b1);
        var v = (b2 << 8) | b3;
        unicodeMap[k] = v;
        count += 1;
      }
      if (count != numChars) {
        throw count + ' != ' + numChars;
      }

      return unicodeMap;
    }();

    var unknownChar = '?'.charCodeAt(0);

    return function(s) {
      var bytes = [];
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charCodeAt(i);
        if (c < 128) {
          bytes.push(c);
        } else {
          var b = unicodeMap[s.charAt(i)];
          if (typeof b == 'number') {
            if ( (b & 0xff) == b) {
              // 1byte
              bytes.push(b);
            } else {
              // 2bytes
              bytes.push(b >>> 8);
              bytes.push(b & 0xff);
            }
          } else {
            bytes.push(unknownChar);
          }
        }
      }
      return bytes;
    };
  };

  //---------------------------------------------------------------------
  // QRMode
  //---------------------------------------------------------------------

  var QRMode = {
    MODE_NUMBER :    1 << 0,
    MODE_ALPHA_NUM : 1 << 1,
    MODE_8BIT_BYTE : 1 << 2,
    MODE_KANJI :     1 << 3
  };

  //---------------------------------------------------------------------
  // QRErrorCorrectionLevel
  //---------------------------------------------------------------------

  var QRErrorCorrectionLevel = {
    L : 1,
    M : 0,
    Q : 3,
    H : 2
  };

  //---------------------------------------------------------------------
  // QRMaskPattern
  //---------------------------------------------------------------------

  var QRMaskPattern = {
    PATTERN000 : 0,
    PATTERN001 : 1,
    PATTERN010 : 2,
    PATTERN011 : 3,
    PATTERN100 : 4,
    PATTERN101 : 5,
    PATTERN110 : 6,
    PATTERN111 : 7
  };

  //---------------------------------------------------------------------
  // QRUtil
  //---------------------------------------------------------------------

  var QRUtil = function() {

    var PATTERN_POSITION_TABLE = [
      [],
      [6, 18],
      [6, 22],
      [6, 26],
      [6, 30],
      [6, 34],
      [6, 22, 38],
      [6, 24, 42],
      [6, 26, 46],
      [6, 28, 50],
      [6, 30, 54],
      [6, 32, 58],
      [6, 34, 62],
      [6, 26, 46, 66],
      [6, 26, 48, 70],
      [6, 26, 50, 74],
      [6, 30, 54, 78],
      [6, 30, 56, 82],
      [6, 30, 58, 86],
      [6, 34, 62, 90],
      [6, 28, 50, 72, 94],
      [6, 26, 50, 74, 98],
      [6, 30, 54, 78, 102],
      [6, 28, 54, 80, 106],
      [6, 32, 58, 84, 110],
      [6, 30, 58, 86, 114],
      [6, 34, 62, 90, 118],
      [6, 26, 50, 74, 98, 122],
      [6, 30, 54, 78, 102, 126],
      [6, 26, 52, 78, 104, 130],
      [6, 30, 56, 82, 108, 134],
      [6, 34, 60, 86, 112, 138],
      [6, 30, 58, 86, 114, 142],
      [6, 34, 62, 90, 118, 146],
      [6, 30, 54, 78, 102, 126, 150],
      [6, 24, 50, 76, 102, 128, 154],
      [6, 28, 54, 80, 106, 132, 158],
      [6, 32, 58, 84, 110, 136, 162],
      [6, 26, 54, 82, 110, 138, 166],
      [6, 30, 58, 86, 114, 142, 170]
    ];
    var G15 = (1 << 10) | (1 << 8) | (1 << 5) | (1 << 4) | (1 << 2) | (1 << 1) | (1 << 0);
    var G18 = (1 << 12) | (1 << 11) | (1 << 10) | (1 << 9) | (1 << 8) | (1 << 5) | (1 << 2) | (1 << 0);
    var G15_MASK = (1 << 14) | (1 << 12) | (1 << 10) | (1 << 4) | (1 << 1);

    var _this = {};

    var getBCHDigit = function(data) {
      var digit = 0;
      while (data != 0) {
        digit += 1;
        data >>>= 1;
      }
      return digit;
    };

    _this.getBCHTypeInfo = function(data) {
      var d = data << 10;
      while (getBCHDigit(d) - getBCHDigit(G15) >= 0) {
        d ^= (G15 << (getBCHDigit(d) - getBCHDigit(G15) ) );
      }
      return ( (data << 10) | d) ^ G15_MASK;
    };

    _this.getBCHTypeNumber = function(data) {
      var d = data << 12;
      while (getBCHDigit(d) - getBCHDigit(G18) >= 0) {
        d ^= (G18 << (getBCHDigit(d) - getBCHDigit(G18) ) );
      }
      return (data << 12) | d;
    };

    _this.getPatternPosition = function(typeNumber) {
      return PATTERN_POSITION_TABLE[typeNumber - 1];
    };

    _this.getMaskFunction = function(maskPattern) {

      switch (maskPattern) {

      case QRMaskPattern.PATTERN000 :
        return function(i, j) { return (i + j) % 2 == 0; };
      case QRMaskPattern.PATTERN001 :
        return function(i, j) { return i % 2 == 0; };
      case QRMaskPattern.PATTERN010 :
        return function(i, j) { return j % 3 == 0; };
      case QRMaskPattern.PATTERN011 :
        return function(i, j) { return (i + j) % 3 == 0; };
      case QRMaskPattern.PATTERN100 :
        return function(i, j) { return (Math.floor(i / 2) + Math.floor(j / 3) ) % 2 == 0; };
      case QRMaskPattern.PATTERN101 :
        return function(i, j) { return (i * j) % 2 + (i * j) % 3 == 0; };
      case QRMaskPattern.PATTERN110 :
        return function(i, j) { return ( (i * j) % 2 + (i * j) % 3) % 2 == 0; };
      case QRMaskPattern.PATTERN111 :
        return function(i, j) { return ( (i * j) % 3 + (i + j) % 2) % 2 == 0; };

      default :
        throw 'bad maskPattern:' + maskPattern;
      }
    };

    _this.getErrorCorrectPolynomial = function(errorCorrectLength) {
      var a = qrPolynomial([1], 0);
      for (var i = 0; i < errorCorrectLength; i += 1) {
        a = a.multiply(qrPolynomial([1, QRMath.gexp(i)], 0) );
      }
      return a;
    };

    _this.getLengthInBits = function(mode, type) {

      if (1 <= type && type < 10) {

        // 1 - 9

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 10;
        case QRMode.MODE_ALPHA_NUM : return 9;
        case QRMode.MODE_8BIT_BYTE : return 8;
        case QRMode.MODE_KANJI     : return 8;
        default :
          throw 'mode:' + mode;
        }

      } else if (type < 27) {

        // 10 - 26

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 12;
        case QRMode.MODE_ALPHA_NUM : return 11;
        case QRMode.MODE_8BIT_BYTE : return 16;
        case QRMode.MODE_KANJI     : return 10;
        default :
          throw 'mode:' + mode;
        }

      } else if (type < 41) {

        // 27 - 40

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 14;
        case QRMode.MODE_ALPHA_NUM : return 13;
        case QRMode.MODE_8BIT_BYTE : return 16;
        case QRMode.MODE_KANJI     : return 12;
        default :
          throw 'mode:' + mode;
        }

      } else {
        throw 'type:' + type;
      }
    };

    _this.getLostPoint = function(qrcode) {

      var moduleCount = qrcode.getModuleCount();

      var lostPoint = 0;

      // LEVEL1

      for (var row = 0; row < moduleCount; row += 1) {
        for (var col = 0; col < moduleCount; col += 1) {

          var sameCount = 0;
          var dark = qrcode.isDark(row, col);

          for (var r = -1; r <= 1; r += 1) {

            if (row + r < 0 || moduleCount <= row + r) {
              continue;
            }

            for (var c = -1; c <= 1; c += 1) {

              if (col + c < 0 || moduleCount <= col + c) {
                continue;
              }

              if (r == 0 && c == 0) {
                continue;
              }

              if (dark == qrcode.isDark(row + r, col + c) ) {
                sameCount += 1;
              }
            }
          }

          if (sameCount > 5) {
            lostPoint += (3 + sameCount - 5);
          }
        }
      };

      // LEVEL2

      for (var row = 0; row < moduleCount - 1; row += 1) {
        for (var col = 0; col < moduleCount - 1; col += 1) {
          var count = 0;
          if (qrcode.isDark(row, col) ) count += 1;
          if (qrcode.isDark(row + 1, col) ) count += 1;
          if (qrcode.isDark(row, col + 1) ) count += 1;
          if (qrcode.isDark(row + 1, col + 1) ) count += 1;
          if (count == 0 || count == 4) {
            lostPoint += 3;
          }
        }
      }

      // LEVEL3

      for (var row = 0; row < moduleCount; row += 1) {
        for (var col = 0; col < moduleCount - 6; col += 1) {
          if (qrcode.isDark(row, col)
              && !qrcode.isDark(row, col + 1)
              &&  qrcode.isDark(row, col + 2)
              &&  qrcode.isDark(row, col + 3)
              &&  qrcode.isDark(row, col + 4)
              && !qrcode.isDark(row, col + 5)
              &&  qrcode.isDark(row, col + 6) ) {
            lostPoint += 40;
          }
        }
      }

      for (var col = 0; col < moduleCount; col += 1) {
        for (var row = 0; row < moduleCount - 6; row += 1) {
          if (qrcode.isDark(row, col)
              && !qrcode.isDark(row + 1, col)
              &&  qrcode.isDark(row + 2, col)
              &&  qrcode.isDark(row + 3, col)
              &&  qrcode.isDark(row + 4, col)
              && !qrcode.isDark(row + 5, col)
              &&  qrcode.isDark(row + 6, col) ) {
            lostPoint += 40;
          }
        }
      }

      // LEVEL4

      var darkCount = 0;

      for (var col = 0; col < moduleCount; col += 1) {
        for (var row = 0; row < moduleCount; row += 1) {
          if (qrcode.isDark(row, col) ) {
            darkCount += 1;
          }
        }
      }

      var ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
      lostPoint += ratio * 10;

      return lostPoint;
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // QRMath
  //---------------------------------------------------------------------

  var QRMath = function() {

    var EXP_TABLE = new Array(256);
    var LOG_TABLE = new Array(256);

    // initialize tables
    for (var i = 0; i < 8; i += 1) {
      EXP_TABLE[i] = 1 << i;
    }
    for (var i = 8; i < 256; i += 1) {
      EXP_TABLE[i] = EXP_TABLE[i - 4]
        ^ EXP_TABLE[i - 5]
        ^ EXP_TABLE[i - 6]
        ^ EXP_TABLE[i - 8];
    }
    for (var i = 0; i < 255; i += 1) {
      LOG_TABLE[EXP_TABLE[i] ] = i;
    }

    var _this = {};

    _this.glog = function(n) {

      if (n < 1) {
        throw 'glog(' + n + ')';
      }

      return LOG_TABLE[n];
    };

    _this.gexp = function(n) {

      while (n < 0) {
        n += 255;
      }

      while (n >= 256) {
        n -= 255;
      }

      return EXP_TABLE[n];
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // qrPolynomial
  //---------------------------------------------------------------------

  function qrPolynomial(num, shift) {

    if (typeof num.length == 'undefined') {
      throw num.length + '/' + shift;
    }

    var _num = function() {
      var offset = 0;
      while (offset < num.length && num[offset] == 0) {
        offset += 1;
      }
      var _num = new Array(num.length - offset + shift);
      for (var i = 0; i < num.length - offset; i += 1) {
        _num[i] = num[i + offset];
      }
      return _num;
    }();

    var _this = {};

    _this.getAt = function(index) {
      return _num[index];
    };

    _this.getLength = function() {
      return _num.length;
    };

    _this.multiply = function(e) {

      var num = new Array(_this.getLength() + e.getLength() - 1);

      for (var i = 0; i < _this.getLength(); i += 1) {
        for (var j = 0; j < e.getLength(); j += 1) {
          num[i + j] ^= QRMath.gexp(QRMath.glog(_this.getAt(i) ) + QRMath.glog(e.getAt(j) ) );
        }
      }

      return qrPolynomial(num, 0);
    };

    _this.mod = function(e) {

      if (_this.getLength() - e.getLength() < 0) {
        return _this;
      }

      var ratio = QRMath.glog(_this.getAt(0) ) - QRMath.glog(e.getAt(0) );

      var num = new Array(_this.getLength() );
      for (var i = 0; i < _this.getLength(); i += 1) {
        num[i] = _this.getAt(i);
      }

      for (var i = 0; i < e.getLength(); i += 1) {
        num[i] ^= QRMath.gexp(QRMath.glog(e.getAt(i) ) + ratio);
      }

      // recursive call
      return qrPolynomial(num, 0).mod(e);
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // QRRSBlock
  //---------------------------------------------------------------------

  var QRRSBlock = function() {

    var RS_BLOCK_TABLE = [

      // L
      // M
      // Q
      // H

      // 1
      [1, 26, 19],
      [1, 26, 16],
      [1, 26, 13],
      [1, 26, 9],

      // 2
      [1, 44, 34],
      [1, 44, 28],
      [1, 44, 22],
      [1, 44, 16],

      // 3
      [1, 70, 55],
      [1, 70, 44],
      [2, 35, 17],
      [2, 35, 13],

      // 4
      [1, 100, 80],
      [2, 50, 32],
      [2, 50, 24],
      [4, 25, 9],

      // 5
      [1, 134, 108],
      [2, 67, 43],
      [2, 33, 15, 2, 34, 16],
      [2, 33, 11, 2, 34, 12],

      // 6
      [2, 86, 68],
      [4, 43, 27],
      [4, 43, 19],
      [4, 43, 15],

      // 7
      [2, 98, 78],
      [4, 49, 31],
      [2, 32, 14, 4, 33, 15],
      [4, 39, 13, 1, 40, 14],

      // 8
      [2, 121, 97],
      [2, 60, 38, 2, 61, 39],
      [4, 40, 18, 2, 41, 19],
      [4, 40, 14, 2, 41, 15],

      // 9
      [2, 146, 116],
      [3, 58, 36, 2, 59, 37],
      [4, 36, 16, 4, 37, 17],
      [4, 36, 12, 4, 37, 13],

      // 10
      [2, 86, 68, 2, 87, 69],
      [4, 69, 43, 1, 70, 44],
      [6, 43, 19, 2, 44, 20],
      [6, 43, 15, 2, 44, 16],

      // 11
      [4, 101, 81],
      [1, 80, 50, 4, 81, 51],
      [4, 50, 22, 4, 51, 23],
      [3, 36, 12, 8, 37, 13],

      // 12
      [2, 116, 92, 2, 117, 93],
      [6, 58, 36, 2, 59, 37],
      [4, 46, 20, 6, 47, 21],
      [7, 42, 14, 4, 43, 15],

      // 13
      [4, 133, 107],
      [8, 59, 37, 1, 60, 38],
      [8, 44, 20, 4, 45, 21],
      [12, 33, 11, 4, 34, 12],

      // 14
      [3, 145, 115, 1, 146, 116],
      [4, 64, 40, 5, 65, 41],
      [11, 36, 16, 5, 37, 17],
      [11, 36, 12, 5, 37, 13],

      // 15
      [5, 109, 87, 1, 110, 88],
      [5, 65, 41, 5, 66, 42],
      [5, 54, 24, 7, 55, 25],
      [11, 36, 12, 7, 37, 13],

      // 16
      [5, 122, 98, 1, 123, 99],
      [7, 73, 45, 3, 74, 46],
      [15, 43, 19, 2, 44, 20],
      [3, 45, 15, 13, 46, 16],

      // 17
      [1, 135, 107, 5, 136, 108],
      [10, 74, 46, 1, 75, 47],
      [1, 50, 22, 15, 51, 23],
      [2, 42, 14, 17, 43, 15],

      // 18
      [5, 150, 120, 1, 151, 121],
      [9, 69, 43, 4, 70, 44],
      [17, 50, 22, 1, 51, 23],
      [2, 42, 14, 19, 43, 15],

      // 19
      [3, 141, 113, 4, 142, 114],
      [3, 70, 44, 11, 71, 45],
      [17, 47, 21, 4, 48, 22],
      [9, 39, 13, 16, 40, 14],

      // 20
      [3, 135, 107, 5, 136, 108],
      [3, 67, 41, 13, 68, 42],
      [15, 54, 24, 5, 55, 25],
      [15, 43, 15, 10, 44, 16],

      // 21
      [4, 144, 116, 4, 145, 117],
      [17, 68, 42],
      [17, 50, 22, 6, 51, 23],
      [19, 46, 16, 6, 47, 17],

      // 22
      [2, 139, 111, 7, 140, 112],
      [17, 74, 46],
      [7, 54, 24, 16, 55, 25],
      [34, 37, 13],

      // 23
      [4, 151, 121, 5, 152, 122],
      [4, 75, 47, 14, 76, 48],
      [11, 54, 24, 14, 55, 25],
      [16, 45, 15, 14, 46, 16],

      // 24
      [6, 147, 117, 4, 148, 118],
      [6, 73, 45, 14, 74, 46],
      [11, 54, 24, 16, 55, 25],
      [30, 46, 16, 2, 47, 17],

      // 25
      [8, 132, 106, 4, 133, 107],
      [8, 75, 47, 13, 76, 48],
      [7, 54, 24, 22, 55, 25],
      [22, 45, 15, 13, 46, 16],

      // 26
      [10, 142, 114, 2, 143, 115],
      [19, 74, 46, 4, 75, 47],
      [28, 50, 22, 6, 51, 23],
      [33, 46, 16, 4, 47, 17],

      // 27
      [8, 152, 122, 4, 153, 123],
      [22, 73, 45, 3, 74, 46],
      [8, 53, 23, 26, 54, 24],
      [12, 45, 15, 28, 46, 16],

      // 28
      [3, 147, 117, 10, 148, 118],
      [3, 73, 45, 23, 74, 46],
      [4, 54, 24, 31, 55, 25],
      [11, 45, 15, 31, 46, 16],

      // 29
      [7, 146, 116, 7, 147, 117],
      [21, 73, 45, 7, 74, 46],
      [1, 53, 23, 37, 54, 24],
      [19, 45, 15, 26, 46, 16],

      // 30
      [5, 145, 115, 10, 146, 116],
      [19, 75, 47, 10, 76, 48],
      [15, 54, 24, 25, 55, 25],
      [23, 45, 15, 25, 46, 16],

      // 31
      [13, 145, 115, 3, 146, 116],
      [2, 74, 46, 29, 75, 47],
      [42, 54, 24, 1, 55, 25],
      [23, 45, 15, 28, 46, 16],

      // 32
      [17, 145, 115],
      [10, 74, 46, 23, 75, 47],
      [10, 54, 24, 35, 55, 25],
      [19, 45, 15, 35, 46, 16],

      // 33
      [17, 145, 115, 1, 146, 116],
      [14, 74, 46, 21, 75, 47],
      [29, 54, 24, 19, 55, 25],
      [11, 45, 15, 46, 46, 16],

      // 34
      [13, 145, 115, 6, 146, 116],
      [14, 74, 46, 23, 75, 47],
      [44, 54, 24, 7, 55, 25],
      [59, 46, 16, 1, 47, 17],

      // 35
      [12, 151, 121, 7, 152, 122],
      [12, 75, 47, 26, 76, 48],
      [39, 54, 24, 14, 55, 25],
      [22, 45, 15, 41, 46, 16],

      // 36
      [6, 151, 121, 14, 152, 122],
      [6, 75, 47, 34, 76, 48],
      [46, 54, 24, 10, 55, 25],
      [2, 45, 15, 64, 46, 16],

      // 37
      [17, 152, 122, 4, 153, 123],
      [29, 74, 46, 14, 75, 47],
      [49, 54, 24, 10, 55, 25],
      [24, 45, 15, 46, 46, 16],

      // 38
      [4, 152, 122, 18, 153, 123],
      [13, 74, 46, 32, 75, 47],
      [48, 54, 24, 14, 55, 25],
      [42, 45, 15, 32, 46, 16],

      // 39
      [20, 147, 117, 4, 148, 118],
      [40, 75, 47, 7, 76, 48],
      [43, 54, 24, 22, 55, 25],
      [10, 45, 15, 67, 46, 16],

      // 40
      [19, 148, 118, 6, 149, 119],
      [18, 75, 47, 31, 76, 48],
      [34, 54, 24, 34, 55, 25],
      [20, 45, 15, 61, 46, 16]
    ];

    var qrRSBlock = function(totalCount, dataCount) {
      var _this = {};
      _this.totalCount = totalCount;
      _this.dataCount = dataCount;
      return _this;
    };

    var _this = {};

    var getRsBlockTable = function(typeNumber, errorCorrectionLevel) {

      switch(errorCorrectionLevel) {
      case QRErrorCorrectionLevel.L :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
      case QRErrorCorrectionLevel.M :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
      case QRErrorCorrectionLevel.Q :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
      case QRErrorCorrectionLevel.H :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
      default :
        return undefined;
      }
    };

    _this.getRSBlocks = function(typeNumber, errorCorrectionLevel) {

      var rsBlock = getRsBlockTable(typeNumber, errorCorrectionLevel);

      if (typeof rsBlock == 'undefined') {
        throw 'bad rs block @ typeNumber:' + typeNumber +
            '/errorCorrectionLevel:' + errorCorrectionLevel;
      }

      var length = rsBlock.length / 3;

      var list = [];

      for (var i = 0; i < length; i += 1) {

        var count = rsBlock[i * 3 + 0];
        var totalCount = rsBlock[i * 3 + 1];
        var dataCount = rsBlock[i * 3 + 2];

        for (var j = 0; j < count; j += 1) {
          list.push(qrRSBlock(totalCount, dataCount) );
        }
      }

      return list;
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // qrBitBuffer
  //---------------------------------------------------------------------

  var qrBitBuffer = function() {

    var _buffer = [];
    var _length = 0;

    var _this = {};

    _this.getBuffer = function() {
      return _buffer;
    };

    _this.getAt = function(index) {
      var bufIndex = Math.floor(index / 8);
      return ( (_buffer[bufIndex] >>> (7 - index % 8) ) & 1) == 1;
    };

    _this.put = function(num, length) {
      for (var i = 0; i < length; i += 1) {
        _this.putBit( ( (num >>> (length - i - 1) ) & 1) == 1);
      }
    };

    _this.getLengthInBits = function() {
      return _length;
    };

    _this.putBit = function(bit) {

      var bufIndex = Math.floor(_length / 8);
      if (_buffer.length <= bufIndex) {
        _buffer.push(0);
      }

      if (bit) {
        _buffer[bufIndex] |= (0x80 >>> (_length % 8) );
      }

      _length += 1;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrNumber
  //---------------------------------------------------------------------

  var qrNumber = function(data) {

    var _mode = QRMode.MODE_NUMBER;
    var _data = data;

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _data.length;
    };

    _this.write = function(buffer) {

      var data = _data;

      var i = 0;

      while (i + 2 < data.length) {
        buffer.put(strToNum(data.substring(i, i + 3) ), 10);
        i += 3;
      }

      if (i < data.length) {
        if (data.length - i == 1) {
          buffer.put(strToNum(data.substring(i, i + 1) ), 4);
        } else if (data.length - i == 2) {
          buffer.put(strToNum(data.substring(i, i + 2) ), 7);
        }
      }
    };

    var strToNum = function(s) {
      var num = 0;
      for (var i = 0; i < s.length; i += 1) {
        num = num * 10 + chatToNum(s.charAt(i) );
      }
      return num;
    };

    var chatToNum = function(c) {
      if ('0' <= c && c <= '9') {
        return c.charCodeAt(0) - '0'.charCodeAt(0);
      }
      throw 'illegal char :' + c;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrAlphaNum
  //---------------------------------------------------------------------

  var qrAlphaNum = function(data) {

    var _mode = QRMode.MODE_ALPHA_NUM;
    var _data = data;

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _data.length;
    };

    _this.write = function(buffer) {

      var s = _data;

      var i = 0;

      while (i + 1 < s.length) {
        buffer.put(
          getCode(s.charAt(i) ) * 45 +
          getCode(s.charAt(i + 1) ), 11);
        i += 2;
      }

      if (i < s.length) {
        buffer.put(getCode(s.charAt(i) ), 6);
      }
    };

    var getCode = function(c) {

      if ('0' <= c && c <= '9') {
        return c.charCodeAt(0) - '0'.charCodeAt(0);
      } else if ('A' <= c && c <= 'Z') {
        return c.charCodeAt(0) - 'A'.charCodeAt(0) + 10;
      } else {
        switch (c) {
        case ' ' : return 36;
        case '$' : return 37;
        case '%' : return 38;
        case '*' : return 39;
        case '+' : return 40;
        case '-' : return 41;
        case '.' : return 42;
        case '/' : return 43;
        case ':' : return 44;
        default :
          throw 'illegal char :' + c;
        }
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qr8BitByte
  //---------------------------------------------------------------------

  var qr8BitByte = function(data) {

    var _mode = QRMode.MODE_8BIT_BYTE;
    var _data = data;
    var _bytes = qrcode.stringToBytes(data);

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _bytes.length;
    };

    _this.write = function(buffer) {
      for (var i = 0; i < _bytes.length; i += 1) {
        buffer.put(_bytes[i], 8);
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrKanji
  //---------------------------------------------------------------------

  var qrKanji = function(data) {

    var _mode = QRMode.MODE_KANJI;
    var _data = data;

    var stringToBytes = qrcode.stringToBytesFuncs['SJIS'];
    if (!stringToBytes) {
      throw 'sjis not supported.';
    }
    !function(c, code) {
      // self test for sjis support.
      var test = stringToBytes(c);
      if (test.length != 2 || ( (test[0] << 8) | test[1]) != code) {
        throw 'sjis not supported.';
      }
    }('\u53cb', 0x9746);

    var _bytes = stringToBytes(data);

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return ~~(_bytes.length / 2);
    };

    _this.write = function(buffer) {

      var data = _bytes;

      var i = 0;

      while (i + 1 < data.length) {

        var c = ( (0xff & data[i]) << 8) | (0xff & data[i + 1]);

        if (0x8140 <= c && c <= 0x9FFC) {
          c -= 0x8140;
        } else if (0xE040 <= c && c <= 0xEBBF) {
          c -= 0xC140;
        } else {
          throw 'illegal char at ' + (i + 1) + '/' + c;
        }

        c = ( (c >>> 8) & 0xff) * 0xC0 + (c & 0xff);

        buffer.put(c, 13);

        i += 2;
      }

      if (i < data.length) {
        throw 'illegal char at ' + (i + 1);
      }
    };

    return _this;
  };

  //=====================================================================
  // GIF Support etc.
  //

  //---------------------------------------------------------------------
  // byteArrayOutputStream
  //---------------------------------------------------------------------

  var byteArrayOutputStream = function() {

    var _bytes = [];

    var _this = {};

    _this.writeByte = function(b) {
      _bytes.push(b & 0xff);
    };

    _this.writeShort = function(i) {
      _this.writeByte(i);
      _this.writeByte(i >>> 8);
    };

    _this.writeBytes = function(b, off, len) {
      off = off || 0;
      len = len || b.length;
      for (var i = 0; i < len; i += 1) {
        _this.writeByte(b[i + off]);
      }
    };

    _this.writeString = function(s) {
      for (var i = 0; i < s.length; i += 1) {
        _this.writeByte(s.charCodeAt(i) );
      }
    };

    _this.toByteArray = function() {
      return _bytes;
    };

    _this.toString = function() {
      var s = '';
      s += '[';
      for (var i = 0; i < _bytes.length; i += 1) {
        if (i > 0) {
          s += ',';
        }
        s += _bytes[i];
      }
      s += ']';
      return s;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // base64EncodeOutputStream
  //---------------------------------------------------------------------

  var base64EncodeOutputStream = function() {

    var _buffer = 0;
    var _buflen = 0;
    var _length = 0;
    var _base64 = '';

    var _this = {};

    var writeEncoded = function(b) {
      _base64 += String.fromCharCode(encode(b & 0x3f) );
    };

    var encode = function(n) {
      if (n < 0) {
        // error.
      } else if (n < 26) {
        return 0x41 + n;
      } else if (n < 52) {
        return 0x61 + (n - 26);
      } else if (n < 62) {
        return 0x30 + (n - 52);
      } else if (n == 62) {
        return 0x2b;
      } else if (n == 63) {
        return 0x2f;
      }
      throw 'n:' + n;
    };

    _this.writeByte = function(n) {

      _buffer = (_buffer << 8) | (n & 0xff);
      _buflen += 8;
      _length += 1;

      while (_buflen >= 6) {
        writeEncoded(_buffer >>> (_buflen - 6) );
        _buflen -= 6;
      }
    };

    _this.flush = function() {

      if (_buflen > 0) {
        writeEncoded(_buffer << (6 - _buflen) );
        _buffer = 0;
        _buflen = 0;
      }

      if (_length % 3 != 0) {
        // padding
        var padlen = 3 - _length % 3;
        for (var i = 0; i < padlen; i += 1) {
          _base64 += '=';
        }
      }
    };

    _this.toString = function() {
      return _base64;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // base64DecodeInputStream
  //---------------------------------------------------------------------

  var base64DecodeInputStream = function(str) {

    var _str = str;
    var _pos = 0;
    var _buffer = 0;
    var _buflen = 0;

    var _this = {};

    _this.read = function() {

      while (_buflen < 8) {

        if (_pos >= _str.length) {
          if (_buflen == 0) {
            return -1;
          }
          throw 'unexpected end of file./' + _buflen;
        }

        var c = _str.charAt(_pos);
        _pos += 1;

        if (c == '=') {
          _buflen = 0;
          return -1;
        } else if (c.match(/^\s$/) ) {
          // ignore if whitespace.
          continue;
        }

        _buffer = (_buffer << 6) | decode(c.charCodeAt(0) );
        _buflen += 6;
      }

      var n = (_buffer >>> (_buflen - 8) ) & 0xff;
      _buflen -= 8;
      return n;
    };

    var decode = function(c) {
      if (0x41 <= c && c <= 0x5a) {
        return c - 0x41;
      } else if (0x61 <= c && c <= 0x7a) {
        return c - 0x61 + 26;
      } else if (0x30 <= c && c <= 0x39) {
        return c - 0x30 + 52;
      } else if (c == 0x2b) {
        return 62;
      } else if (c == 0x2f) {
        return 63;
      } else {
        throw 'c:' + c;
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // gifImage (B/W)
  //---------------------------------------------------------------------

  var gifImage = function(width, height) {

    var _width = width;
    var _height = height;
    var _data = new Array(width * height);

    var _this = {};

    _this.setPixel = function(x, y, pixel) {
      _data[y * _width + x] = pixel;
    };

    _this.write = function(out) {

      //---------------------------------
      // GIF Signature

      out.writeString('GIF87a');

      //---------------------------------
      // Screen Descriptor

      out.writeShort(_width);
      out.writeShort(_height);

      out.writeByte(0x80); // 2bit
      out.writeByte(0);
      out.writeByte(0);

      //---------------------------------
      // Global Color Map

      // black
      out.writeByte(0x00);
      out.writeByte(0x00);
      out.writeByte(0x00);

      // white
      out.writeByte(0xff);
      out.writeByte(0xff);
      out.writeByte(0xff);

      //---------------------------------
      // Image Descriptor

      out.writeString(',');
      out.writeShort(0);
      out.writeShort(0);
      out.writeShort(_width);
      out.writeShort(_height);
      out.writeByte(0);

      //---------------------------------
      // Local Color Map

      //---------------------------------
      // Raster Data

      var lzwMinCodeSize = 2;
      var raster = getLZWRaster(lzwMinCodeSize);

      out.writeByte(lzwMinCodeSize);

      var offset = 0;

      while (raster.length - offset > 255) {
        out.writeByte(255);
        out.writeBytes(raster, offset, 255);
        offset += 255;
      }

      out.writeByte(raster.length - offset);
      out.writeBytes(raster, offset, raster.length - offset);
      out.writeByte(0x00);

      //---------------------------------
      // GIF Terminator
      out.writeString(';');
    };

    var bitOutputStream = function(out) {

      var _out = out;
      var _bitLength = 0;
      var _bitBuffer = 0;

      var _this = {};

      _this.write = function(data, length) {

        if ( (data >>> length) != 0) {
          throw 'length over';
        }

        while (_bitLength + length >= 8) {
          _out.writeByte(0xff & ( (data << _bitLength) | _bitBuffer) );
          length -= (8 - _bitLength);
          data >>>= (8 - _bitLength);
          _bitBuffer = 0;
          _bitLength = 0;
        }

        _bitBuffer = (data << _bitLength) | _bitBuffer;
        _bitLength = _bitLength + length;
      };

      _this.flush = function() {
        if (_bitLength > 0) {
          _out.writeByte(_bitBuffer);
        }
      };

      return _this;
    };

    var getLZWRaster = function(lzwMinCodeSize) {

      var clearCode = 1 << lzwMinCodeSize;
      var endCode = (1 << lzwMinCodeSize) + 1;
      var bitLength = lzwMinCodeSize + 1;

      // Setup LZWTable
      var table = lzwTable();

      for (var i = 0; i < clearCode; i += 1) {
        table.add(String.fromCharCode(i) );
      }
      table.add(String.fromCharCode(clearCode) );
      table.add(String.fromCharCode(endCode) );

      var byteOut = byteArrayOutputStream();
      var bitOut = bitOutputStream(byteOut);

      // clear code
      bitOut.write(clearCode, bitLength);

      var dataIndex = 0;

      var s = String.fromCharCode(_data[dataIndex]);
      dataIndex += 1;

      while (dataIndex < _data.length) {

        var c = String.fromCharCode(_data[dataIndex]);
        dataIndex += 1;

        if (table.contains(s + c) ) {

          s = s + c;

        } else {

          bitOut.write(table.indexOf(s), bitLength);

          if (table.size() < 0xfff) {

            if (table.size() == (1 << bitLength) ) {
              bitLength += 1;
            }

            table.add(s + c);
          }

          s = c;
        }
      }

      bitOut.write(table.indexOf(s), bitLength);

      // end code
      bitOut.write(endCode, bitLength);

      bitOut.flush();

      return byteOut.toByteArray();
    };

    var lzwTable = function() {

      var _map = {};
      var _size = 0;

      var _this = {};

      _this.add = function(key) {
        if (_this.contains(key) ) {
          throw 'dup key:' + key;
        }
        _map[key] = _size;
        _size += 1;
      };

      _this.size = function() {
        return _size;
      };

      _this.indexOf = function(key) {
        return _map[key];
      };

      _this.contains = function(key) {
        return typeof _map[key] != 'undefined';
      };

      return _this;
    };

    return _this;
  };

  var createDataURL = function(width, height, getPixel) {
    var gif = gifImage(width, height);
    for (var y = 0; y < height; y += 1) {
      for (var x = 0; x < width; x += 1) {
        gif.setPixel(x, y, getPixel(x, y) );
      }
    }

    var b = byteArrayOutputStream();
    gif.write(b);

    var base64 = base64EncodeOutputStream();
    var bytes = b.toByteArray();
    for (var i = 0; i < bytes.length; i += 1) {
      base64.writeByte(bytes[i]);
    }
    base64.flush();

    return 'data:image/gif;base64,' + base64;
  };

  //---------------------------------------------------------------------
  // returns qrcode function.

  return qrcode;
}();

// multibyte support
!function() {

  qrcode.stringToBytesFuncs['UTF-8'] = function(s) {
    // http://stackoverflow.com/questions/18729405/how-to-convert-utf8-string-to-byte-array
    function toUTF8Array(str) {
      var utf8 = [];
      for (var i=0; i < str.length; i++) {
        var charcode = str.charCodeAt(i);
        if (charcode < 0x80) utf8.push(charcode);
        else if (charcode < 0x800) {
          utf8.push(0xc0 | (charcode >> 6),
              0x80 | (charcode & 0x3f));
        }
        else if (charcode < 0xd800 || charcode >= 0xe000) {
          utf8.push(0xe0 | (charcode >> 12),
              0x80 | ((charcode>>6) & 0x3f),
              0x80 | (charcode & 0x3f));
        }
        // surrogate pair
        else {
          i++;
          // UTF-16 encodes 0x10000-0x10FFFF by
          // subtracting 0x10000 and splitting the
          // 20 bits of 0x0-0xFFFFF into two halves
          charcode = 0x10000 + (((charcode & 0x3ff)<<10)
            | (str.charCodeAt(i) & 0x3ff));
          utf8.push(0xf0 | (charcode >>18),
              0x80 | ((charcode>>12) & 0x3f),
              0x80 | ((charcode>>6) & 0x3f),
              0x80 | (charcode & 0x3f));
        }
      }
      return utf8;
    }
    return toUTF8Array(s);
  };

}();

(function (factory) {
  if (typeof define === 'function' && define.amd) {
      define([], factory);
  } else if (typeof exports === 'object') {
      module.exports = factory();
  }
}(function () {
    return qrcode;
}));

/* Tableau de bord GBK Audience */
(() => {
'use strict';

const app = document.getElementById('app');
const DEMO = window.GBK_DEMO || null;
const ONGLETS = [['apercu', 'Aperçu'], ['contacts', 'Contacts'], ['photos', 'Photos'], ['liens', 'Liens suivis'], ['sante', 'Santé du site'], ['aide', 'Réglages']];
const PERIODES = [[1, 'Aujourd\u2019hui'], [7, '7 jours'], [30, '30 jours'], [90, '3 mois'], [365, '12 mois']];
const NOMS_PAGES = { '/': 'Accueil', '/en/': 'Home (EN)', '/competitions/': 'Compétitions', '/series-editoriales/': 'Séries éditoriales', '/travailler-ensemble/': 'Travailler ensemble', '/a-propos/': 'À propos', '/mentions-legales/': 'Mentions légales', '/competitions/tba-5-paris/': 'TBA 5 Paris', '/competitions/tout-a-blocs-2026/': 'Tout à Blocs 2026', '/series-editoriales/antoine-girard/': 'Série Antoine Girard', '/series-editoriales/antoine-girard/extrait/': 'Série Antoine Girard, texte' };
const CANAUX = { whatsapp: 'WhatsApp', email: 'E-mail', copy: 'Message copié', instagram: 'Instagram', linkedin: 'LinkedIn' };
const PROJETS = { club: 'Suivi de club en compétition', event: 'Événement ou marque', editorial: 'Série éditoriale', other: 'Autre demande' };

const lire = (k, v) => { try { return localStorage.getItem(k) || v; } catch { return v; } };
const ecrire = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
let onglet = 'apercu';
let periode = Number(lire('gbk-periode', 30));
let donnees = null;

const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nb = n => Math.round(Number(n) || 0).toLocaleString('fr-FR');
const pct = (n, d = 0) => (Number(n) || 0).toLocaleString('fr-FR', { style: 'percent', maximumFractionDigits: d });
const duree = s => { s = Math.round(s || 0); return s < 60 ? s + ' s' : Math.floor(s / 60) + ' min ' + String(s % 60).padStart(2, '0'); };
const dateCourte = j => new Date(j + 'T12:00:00Z').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
const horodatage = t => new Date(t).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' });
const nomPage = p => NOMS_PAGES[p] || p;
const nomPays = c => { if (!c || c === 'XX' || c === 'T1') return 'Inconnu'; try { return new Intl.DisplayNames(['fr'], { type: 'region' }).of(c); } catch { return c; } };
const nomLangue = c => { if (!c) return 'Inconnue'; try { const n = new Intl.DisplayNames(['fr'], { type: 'language' }).of(c); return n[0].toUpperCase() + n.slice(1); } catch { return c; } };

async function api(chemin, options = {}) {
  if (DEMO) return DEMO(chemin, options);
  const r = await fetch(chemin, { ...options, headers: { 'x-gbk': '1', ...(options.body ? { 'content-type': 'application/json' } : {}) } });
  if (r.status === 401) { location.reload(); throw new Error('session expirée'); }
  if (r.status === 204) return {};
  const j = await r.json();
  if (!r.ok) throw new Error(j.erreur || 'Erreur');
  return j;
}

/* ---------- Infobulle ---------- */
const bulle = document.createElement('div');
bulle.className = 'bulle';
bulle.hidden = true;
document.body.append(bulle);
function montrerBulle(html, x, y) {
  bulle.innerHTML = html;
  bulle.hidden = false;
  const r = bulle.getBoundingClientRect();
  bulle.style.left = Math.max(8, Math.min(x + 14, innerWidth - r.width - 8)) + 'px';
  bulle.style.top = Math.max(8, y - r.height - 10) + 'px';
}
const cacherBulle = () => { bulle.hidden = true; };

/* ---------- Graphiques ---------- */
function graduation(max) {
  const brut = Math.max(max, 1) / 4, p = Math.pow(10, Math.floor(Math.log10(brut)));
  const pas = Math.max(1, [1, 2, 2.5, 5, 10].map(m => m * p).find(v => v >= brut));
  return { pas, haut: pas * Math.max(1, Math.ceil(Math.max(max, 1) / pas)) };
}

function graphique(el, points, series, type) {
  const L = Math.max(260, el.clientWidth), H = 220, g = 40, d = 12, h = 10, b = 26;
  const larg = L - g - d, haut = H - h - b;
  const { pas, haut: maxi } = graduation(Math.max(...points.flatMap(p => series.map(s => p[s.cle]))));
  const n = points.length;
  const x = i => type === 'barres' ? g + (i + .5) * larg / n : g + (n === 1 ? larg / 2 : i * larg / (n - 1));
  const y = v => h + haut - v / maxi * haut;
  let s = `<svg viewBox="0 0 ${L} ${H}" width="${L}" height="${H}" role="img" aria-label="${esc(series.map(z => z.nom).join(' et '))}">`;
  for (let v = 0; v <= maxi; v += pas) s += `<line class="${v ? 'grille' : 'base'}" x1="${g}" x2="${L - d}" y1="${y(v)}" y2="${y(v)}"/><text class="axe" x="${g - 6}" y="${y(v) + 4}" text-anchor="end">${nb(v)}</text>`;
  const saut = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(larg / 64))));
  points.forEach((p, i) => { if (i % saut === 0) s += `<text class="axe" x="${x(i)}" y="${H - 8}" text-anchor="middle">${esc(p.court)}</text>`; });
  if (type === 'barres') {
    const l = Math.min(24, Math.max(1.5, larg / n - 2));
    points.forEach((p, i) => {
      const v = p[series[0].cle];
      if (!v) return;
      const r = Math.min(4, l / 2, v / maxi * haut), x0 = x(i) - l / 2, y0 = y(v), bas = y(0);
      s += `<path style="fill:var(${series[0].couleur})" d="M${x0} ${bas}V${y0 + r}Q${x0} ${y0} ${x0 + r} ${y0}H${x0 + l - r}Q${x0 + l} ${y0} ${x0 + l} ${y0 + r}V${bas}Z"/>`;
    });
  } else {
    series.forEach((z, k) => {
      const trace = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p[z.cle]).toFixed(1)}`).join('');
      if (k === 0 && n > 1) s += `<path style="fill:var(${z.couleur});opacity:.1" d="${trace}L${x(n - 1)} ${y(0)}L${x(0)} ${y(0)}Z"/>`;
      s += `<path class="ligne" style="stroke:var(${z.couleur})" d="${trace}"/>`;
      if (n <= 1) s += `<circle class="point" cx="${x(0)}" cy="${y(points[0][z.cle])}" r="5" style="fill:var(${z.couleur})"/>`;
    });
  }
  s += `<line class="repere" x1="0" x2="0" y1="${h}" y2="${h + haut}" visibility="hidden"/>` + series.map(z => `<circle class="point curseur" r="4.5" style="fill:var(${z.couleur})" visibility="hidden"/>`).join('') + '</svg>';
  el.innerHTML = s;
  const svg = el.firstChild, repere = svg.querySelector('.repere'), marques = svg.querySelectorAll('.curseur');
  const bouger = e => {
    const r = svg.getBoundingClientRect(), px = (e.clientX - r.left) * L / r.width;
    const i = Math.max(0, Math.min(n - 1, type === 'barres' ? Math.floor((px - g) / (larg / n)) : Math.round((px - g) / (larg / Math.max(1, n - 1)))));
    repere.setAttribute('x1', x(i)); repere.setAttribute('x2', x(i)); repere.setAttribute('visibility', 'visible');
    if (type !== 'barres') marques.forEach((m, k) => { m.setAttribute('cx', x(i)); m.setAttribute('cy', y(points[i][series[k].cle])); m.setAttribute('visibility', 'visible'); });
    montrerBulle(`<b>${esc(points[i].long)}</b>` + series.map(z => `<span><i style="background:var(${z.couleur})"></i>${esc(z.nom)}<em>${nb(points[i][z.cle])}</em></span>`).join(''), e.clientX, e.clientY);
  };
  svg.addEventListener('pointermove', bouger);
  svg.addEventListener('pointerdown', bouger);
  svg.addEventListener('pointerleave', () => { repere.setAttribute('visibility', 'hidden'); marques.forEach(m => m.setAttribute('visibility', 'hidden')); cacherBulle(); });
}

/* Série complète (jours ou heures sans visite compris), regroupée par semaine au-delà de 3 mois */
function seriesCompletes(d) {
  const vues = new Map(d.serie.map(l => [String(l.x), l])), contacts = new Map(d.serieContacts.map(l => [String(l.x), l.n]));
  let points = [];
  if (d.periode.n === 1) {
    for (let h = 0; h < 24; h++) points.push({ court: h + ' h', long: `${h} h à ${h + 1} h`, k: String(h) });
  } else {
    for (let i = 0; i < d.periode.n; i++) {
      const j = new Date(Date.parse(d.periode.de + 'T12:00:00Z') + i * 864e5).toISOString().slice(0, 10);
      points.push({ court: dateCourte(j), long: dateCourte(j), k: j });
    }
  }
  points = points.map(p => ({ ...p, vues: vues.get(p.k)?.vues || 0, visiteurs: vues.get(p.k)?.visiteurs || 0, contacts: contacts.get(p.k) || 0 }));
  if (points.length <= 100) return points;
  const semaines = [];
  for (let i = 0; i < points.length; i += 7) {
    const t = points.slice(i, i + 7), s = k => t.reduce((a, p) => a + p[k], 0);
    semaines.push({ court: t[0].court, long: `Du ${t[0].long} au ${t[t.length - 1].long}`, vues: s('vues'), visiteurs: s('visiteurs'), contacts: s('contacts') });
  }
  return semaines;
}

/* ---------- Briques d'affichage ---------- */
function tuile(titre, valeur, actuel, avant, options = {}) {
  let evolution = '<span class="neutre">pas de comparaison</span>';
  if (avant > 0 && actuel != null) {
    const e = (actuel - avant) / avant, bon = options.inverse ? e < 0 : e > 0;
    evolution = Math.abs(e) < .005 ? '<span class="neutre">stable</span>' : `<span class="${bon ? 'mieux' : 'moins'}">${e > 0 ? '▲' : '▼'} ${pct(Math.abs(e))}</span>`;
  }
  return `<div class="tuile"><h3>${titre}</h3><strong>${valeur}</strong>${evolution}</div>`;
}
function barres(lignes, { nom = l => l.nom, valeur = l => l.n, suite = null, vide = 'Pas encore de données.', entetes = null } = {}) {
  if (!lignes.length) return `<p class="vide">${vide}</p>`;
  const max = Math.max(...lignes.map(valeur), 1);
  return `<div class="liste">${entetes ? `<div class="rang tete"><span>${entetes[0]}</span><span>${entetes[1]}</span></div>` : ''}${lignes.map(l =>
    `<div class="rang"><span class="nom" title="${esc(nom(l))}">${esc(nom(l))}</span><span class="val">${suite ? suite(l) : nb(valeur(l))}</span><span class="piste"><i style="width:${Math.max(1, valeur(l) / max * 100)}%"></i></span></div>`).join('')}</div>`;
}
const carte = (titre, corps, classe = '', aide = '') => `<section class="carte ${classe}"><h2>${titre}</h2>${aide ? `<p class="aide">${aide}</p>` : ''}${corps}</section>`;

/* ---------- Onglets ---------- */
function vueApercu(d) {
  const t = d.total, a = d.avant;
  const taux = x => x.visites ? x.visitesContact / x.visites : 0;
  const points = seriesCompletes(d);
  const jours = ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.'];
  const grille = new Map(d.moments.map(m => [((m.j + 6) % 7) + '-' + m.h, m.n])), maxG = Math.max(1, ...d.moments.map(m => m.n));
  const chaleur = `<div class="defile"><div class="chaleur"><span></span>${Array.from({ length: 24 }, (_, h) => `<span class="h">${h % 3 ? '' : h + ' h'}</span>`).join('')}${jours.map((j, ji) =>
    `<span class="j">${j}</span>` + Array.from({ length: 24 }, (_, h) => { const v = grille.get(ji + '-' + h) || 0; return `<i data-n="${v}" data-t="${j} ${h} h" data-r="${v ? Math.ceil(v / maxG * 5) : 0}"></i>`; }).join('')).join('')}</div></div>`;
  return {
    html: `<div class="tuiles">
      ${tuile('Visiteurs', nb(t.visiteurs), t.visiteurs, a.visiteurs)}
      ${tuile('Visites', nb(t.visites), t.visites, a.visites)}
      ${tuile('Pages vues', nb(t.vues), t.vues, a.vues)}
      ${tuile('Durée d\u2019une visite', duree(t.duree), t.duree, a.duree)}
      ${tuile('Visites d\u2019une seule page', pct(t.rebond), t.rebond, a.rebond, { inverse: true })}
      ${tuile('Clics de contact', nb(t.clics), t.clics, a.clics)}
    </div>
    ${carte('Fréquentation', `<div class="legende"><span><i style="background:var(--s1)"></i>Pages vues</span><span><i style="background:var(--s2)"></i>Visiteurs</span></div><div id="g-freq"></div>
      <details><summary>Voir le tableau</summary><div class="defile haut"><table><tr><th>Date</th><th>Visiteurs</th><th>Pages vues</th><th>Contacts</th></tr>${points.map(p => `<tr><td>${esc(p.long)}</td><td>${nb(p.visiteurs)}</td><td>${nb(p.vues)}</td><td>${nb(p.contacts)}</td></tr>`).join('')}</table></div></details>`, 'large')}
    ${carte('D\u2019où viennent les visiteurs', barres(d.sources, { valeur: l => l.visites, suite: l => `${nb(l.visites)}${l.contacts ? ` <b class="puce">${nb(l.contacts)} contact${l.contacts > 1 ? 's' : ''}</b>` : ''}`, entetes: ['Source', 'Visites'] }))}
    ${carte('Pages les plus vues', barres(d.pages.slice(0, 12), { nom: l => nomPage(l.page), valeur: l => l.vues, suite: l => `${nb(l.vues)} <small>${l.duree ? duree(l.duree) : ''}</small>`, entetes: ['Page', 'Vues · temps moyen'] }))}
    ${carte('Quand viennent-ils ?', chaleur, 'large', 'Heure de Paris. Plus la case est foncée, plus il y a de pages vues : utile pour choisir le moment de vos publications.')}
    ${carte('Pays', barres(d.pays, { nom: l => nomPays(l.nom) }))}
    ${carte('Régions en France', barres(d.regions, { nom: l => l.nom || 'Inconnue' }))}
    ${carte('Appareils', barres(d.appareils) + '<h4>Systèmes</h4>' + barres(d.systemes))}
    ${carte('Navigateurs', barres(d.navigateurs) + '<h4>Langue de l\u2019appareil</h4>' + barres(d.langues, { nom: l => nomLangue(l.nom) }))}
    <p class="pied">${d.periode.n === 1 ? 'Comparaison avec hier à la même heure.' : 'Comparaison avec la période précédente de même durée.'} Visiteurs : comptés une fois par jour. Taux de contact : ${pct(taux(t), 1)} des visites.
      <button class="lien" id="export">Exporter en CSV</button></p>`,
    apres() {
      graphique(document.getElementById('g-freq'), points, [{ cle: 'vues', nom: 'Pages vues', couleur: '--s1' }, { cle: 'visiteurs', nom: 'Visiteurs', couleur: '--s2' }]);
      const c = app.querySelector('.chaleur');
      c.addEventListener('pointermove', e => { const i = e.target.closest('i'); if (!i) return cacherBulle(); montrerBulle(`<b>${esc(i.dataset.t)}</b><span>Pages vues<em>${nb(i.dataset.n)}</em></span>`, e.clientX, e.clientY); });
      c.addEventListener('pointerleave', cacherBulle);
      document.getElementById('export').onclick = () => exporter(d, points);
    }
  };
}

function vueContacts(d) {
  const t = d.total, points = seriesCompletes(d);
  const canaux = {}, projets = {};
  d.actions.forEach(x => {
    if (x.nom === 'contact_open') return;
    canaux[x.nom] = (canaux[x.nom] || 0) + x.n;
    if (PROJETS[x.detail] && ['whatsapp', 'email', 'copy'].includes(x.nom)) projets[x.detail] = (projets[x.detail] || 0) + x.n;
  });
  const lignes = o => Object.entries(o).map(([k, n]) => ({ k, n })).sort((a, b) => b.n - a.n);
  const etapes = [{ nom: 'Visites', n: t.visites }, { nom: 'Ont ouvert le formulaire', n: d.ouvertures }, { nom: 'Ont cliqué pour vous écrire', n: t.visitesContact }];
  return {
    html: `<div class="tuiles">
      ${tuile('Clics de contact', nb(t.clics), t.clics, d.avant.clics)}
      ${tuile('Taux de contact', pct(t.visites ? t.visitesContact / t.visites : 0, 1), t.visites ? t.visitesContact / t.visites : 0, d.avant.visites ? d.avant.visitesContact / d.avant.visites : 0)}
      ${tuile('Visites avec formulaire ouvert', nb(d.ouvertures), d.ouvertures, d.ouverturesAvant)}
    </div>
    ${carte('Clics de contact dans le temps', '<div id="g-contacts"></div>', 'large', 'WhatsApp, e-mail et « Copier le message ». Un clic indique une intention : le site ne sait pas si le message est ensuite envoyé.')}
    ${carte('De la visite au contact', barres(etapes, { suite: l => `${nb(l.n)} <small>${t.visites ? pct(l.n / t.visites) : ''}</small>` }))}
    ${carte('Sources qui apportent des contacts', barres(d.sources.filter(s => s.contacts).sort((a, b) => b.contacts - a.contacts), { valeur: l => l.contacts, suite: l => `${nb(l.contacts)} <small>sur ${nb(l.visites)} visites</small>`, vide: 'Aucun contact sur la période.' }))}
    ${carte('Moyen choisi', barres(lignes(canaux), { nom: l => CANAUX[l.k] || l.k, vide: 'Aucun clic sur la période.' }), '', 'Instagram et LinkedIn sont des visites de vos profils, non comptées comme contacts.')}
    ${carte('Type de projet demandé', barres(lignes(projets), { nom: l => PROJETS[l.k], vide: 'Aucune demande par le formulaire.' }))}`,
    apres() { graphique(document.getElementById('g-contacts'), points, [{ cle: 'contacts', nom: 'Contacts', couleur: '--s1' }], 'barres'); }
  };
}

function vuePhotos(d) {
  const nom = p => p.split('/').pop().replace(/\.(webp|jpe?g|png)$/i, '').replace(/-\d+$/, '').replace(/-/g, ' ').replace(/^./, c => c.toUpperCase());
  return {
    html: carte('Vos photos les plus regardées', d.photos.length ? `<ol class="photos">${d.photos.map((p, i) =>
      `<li><img loading="lazy" alt="" src="${esc(DEMO ? (window.GBK_VIGNETTES?.[p.photo] || d.site + p.photo) : d.site + p.photo.replace(/\.(\w+)$/, '-m.$1'))}" data-repli="${esc(d.site + p.photo)}"><div><b>${i + 1}. ${esc(nom(p.photo))}</b><span>${nb(p.vues)} affichages en grand · ${nb(p.visiteurs)} visiteurs</span></div></li>`).join('')}</ol>` : '<p class="vide">Aucune photo ouverte en grand sur la période.</p>', 'large',
      'Une photo est comptée quand un visiteur l\u2019affiche en plein écran. C\u2019est un bon indice pour choisir vos photos de couverture et vos publications.'),
    apres() { app.querySelectorAll('img[data-repli]').forEach(i => i.addEventListener('error', () => { if (i.src !== i.dataset.repli) i.src = i.dataset.repli; }, { once: true })); }
  };
}

function qrSvg(texte) {
  const q = qrcode(0, 'M');
  q.addData(texte);
  q.make();
  const n = q.getModuleCount(), m = 4;
  let p = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) p += `M${c + m} ${r + m}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + 2 * m} ${n + 2 * m}" width="1200" height="1200" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${p}" fill="#000"/></svg>`;
}
function telecharger(nom, contenu, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([contenu], { type }));
  a.download = nom;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

function vueLiens(d, liens) {
  const url = l => liens.site + l.page + '?s=' + l.code;
  return {
    html: carte('Nouveau lien suivi', `<form id="f-lien" class="ligne-form">
        <label>Nom<input name="nom" maxlength="60" required placeholder="Bio Instagram, carte de visite, mail clubs de Lyon…"></label>
        <label>Page d\u2019arrivée<select name="page">${Object.entries(NOMS_PAGES).filter(([p]) => p !== '/mentions-legales/').map(([p, n]) => `<option value="${p}">${esc(n)}</option>`).join('')}</select></label>
        <button class="principal">Créer</button></form>`, 'large',
        'Un lien par support, pour savoir ce qui vous amène des visiteurs et des contacts. Créez-en un par campagne et non par personne : la mesure doit rester anonyme.')
      + carte('Mes liens', liens.liens.length ? `<ul class="liens">${liens.liens.map(l => `<li>
        <div class="qr" title="Code QR">${qrSvg(url(l))}</div>
        <div class="infos"><b>${esc(l.nom)}</b><code>${esc(url(l))}</code><span>${nb(l.visites)} visite${l.visites > 1 ? 's' : ''} · ${nb(l.contacts)} contact${l.contacts > 1 ? 's' : ''}</span>
        <div class="boutons"><button data-copier="${esc(url(l))}">Copier le lien</button><button data-qr="${esc(l.code)}" data-url="${esc(url(l))}">Télécharger le code QR</button><button class="discret" data-suppr="${esc(l.code)}">Supprimer</button></div></div></li>`).join('')}</ul>` : '<p class="vide">Aucun lien pour le moment.</p>', 'large'),
    apres() {
      document.getElementById('f-lien').onsubmit = async e => {
        e.preventDefault();
        const f = new FormData(e.target);
        await api('/api/liens', { method: 'POST', body: JSON.stringify({ nom: f.get('nom'), page: f.get('page') }) });
        charger();
      };
      app.querySelectorAll('[data-copier]').forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.copier); b.textContent = 'Lien copié'; } catch { b.textContent = 'Copie impossible'; } });
      app.querySelectorAll('[data-qr]').forEach(b => b.onclick = () => telecharger(`qr-${b.dataset.qr}.svg`, qrSvg(b.dataset.url), 'image/svg+xml'));
      app.querySelectorAll('[data-suppr]').forEach(b => b.onclick = async () => {
        if (b.dataset.sur !== '1') { b.dataset.sur = '1'; b.textContent = 'Confirmer la suppression'; return; }
        await api('/api/liens?code=' + encodeURIComponent(b.dataset.suppr), { method: 'DELETE' });
        charger();
      });
    }
  };
}

function vueSante(d, e) {
  const dispo = x => x.n ? pct(x.dispo, 2) : 'en attente';
  const u = e.dernier;
  const points = e.courbe.map(c => { const h = new Date(c.ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }); return { court: h, long: h, ms: c.ok ? c.ms : 0 }; });
  return {
    html: `<div class="etat ${u ? (u.ok ? 'ok' : 'ko') : ''}"><b>${u ? (u.ok ? '✓ Votre site est en ligne' : '✕ Votre site ne répond pas') : 'Premier contrôle à venir'}</b><span>${u ? `Dernier contrôle : ${horodatage(u.ts)} · réponse ${u.code || 'aucune'} en ${nb(u.ms)} ms` : 'Un contrôle a lieu toutes les 5 minutes.'}</span><button id="verif">Vérifier maintenant</button></div>
    <div class="tuiles">${[['Disponibilité 24 h', e.jour], ['7 jours', e.semaine], ['30 jours', e.mois]].map(([t, x]) => `<div class="tuile"><h3>${t}</h3><strong>${dispo(x)}</strong><span class="neutre">${x.n ? 'réponse moyenne ' + nb(x.ms) + ' ms' : ''}</span></div>`).join('')}</div>
    ${carte('Temps de réponse sur 24 h (ms)', points.length ? '<div id="g-ms"></div>' : '<p class="vide">Pas encore de mesure.</p>', 'large', 'Mesuré depuis le réseau Cloudflare, pas depuis le téléphone d\u2019un visiteur.')}
    ${carte('Derniers incidents', e.pannes.length ? `<table><tr><th>Date</th><th>Réponse</th></tr>${e.pannes.map(p => `<tr><td>${horodatage(p.ts)}</td><td>${p.code || 'aucune'}</td></tr>`).join('')}</table>` : '<p class="vide">Aucun incident enregistré.</p>')}
    ${carte('Alerte sur votre téléphone', e.alerte ? '<p>✓ Les alertes sont activées : vous êtes prévenu après deux échecs consécutifs, puis au retour du site.</p>' : '<p>Les alertes ne sont pas encore activées. Installez l\u2019application gratuite <b>ntfy</b>, abonnez-vous à un sujet au nom long et difficile à deviner, puis ajoutez dans Cloudflare la variable <code>ALERTE_URL</code> avec la valeur <code>https://ntfy.sh/votre-sujet</code>.</p>')}`,
    apres() {
      if (points.length) graphique(document.getElementById('g-ms'), points, [{ cle: 'ms', nom: 'Réponse (ms)', couleur: '--s1' }]);
      document.getElementById('verif').onclick = async ev => { ev.target.disabled = true; ev.target.textContent = 'Contrôle…'; await api('/api/controle', { method: 'POST' }); charger(); };
    }
  };
}

function vueAide(d) {
  return {
    html: carte('Ne pas compter vos propres visites', `<p>Ouvrez ce lien une fois sur chacun de vos appareils :</p><p><a href="${esc(d.site)}/?stats=off" target="_blank" rel="noopener">${esc(d.site)}/?stats=off</a></p><p>Pour recommencer à les compter, remplacez <code>off</code> par <code>on</code>.</p>`)
      + carte('Installer l\u2019application', '<p><b>iPhone ou iPad :</b> dans Safari, Partager puis « Sur l\u2019écran d\u2019accueil ».</p><p><b>Android :</b> dans Chrome, menu puis « Installer l\u2019application » ou « Ajouter à l\u2019écran d\u2019accueil ».</p><p><b>PC :</b> dans Chrome ou Edge, icône d\u2019installation dans la barre d\u2019adresse.</p>')
      + carte('Les recherches Google', '<p>Les mots tapés dans Google ne sont transmis à aucun site. L\u2019outil gratuit de Google, Search Console, les fournit : positions, mots recherchés, pages indexées.</p><p><a href="https://search.google.com/search-console" target="_blank" rel="noopener">Ouvrir Search Console</a></p>')
      + carte('Vie privée', '<p>Aucun cookie. L\u2019adresse IP n\u2019est pas enregistrée : elle sert à calculer un identifiant anonyme qui change chaque jour. Les données sont effacées après 25 mois.</p>')
      + carte('Session', '<p><button id="sortir">Se déconnecter</button></p>'),
    apres() { document.getElementById('sortir').onclick = async () => { await api('/logout', { method: 'POST' }); location.reload(); }; }
  };
}

function exporter(d, points) {
  const cellule = v => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const l = [];
  const bloc = (titre, entetes, rangs) => { l.push([titre], entetes, ...rangs, []); };
  bloc('Fréquentation', ['Date', 'Visiteurs', 'Pages vues', 'Contacts'], points.map(p => [p.long, p.visiteurs, p.vues, p.contacts]));
  bloc('Sources', ['Source', 'Visites', 'Contacts'], d.sources.map(s => [s.nom, s.visites, s.contacts]));
  bloc('Pages', ['Page', 'Vues', 'Visiteurs', 'Temps moyen (s)'], d.pages.map(p => [p.page, p.vues, p.visiteurs, p.duree]));
  bloc('Photos', ['Photo', 'Affichages', 'Visiteurs'], d.photos.map(p => [p.photo, p.vues, p.visiteurs]));
  telecharger(`audience-${d.periode.de}-au-${d.periode.a}.csv`, '\ufeff' + l.map(r => r.map(cellule).join(';')).join('\r\n'), 'text/csv;charset=utf-8');
}

/* ---------- Structure ---------- */
app.innerHTML = `${DEMO ? '<div class="demo">Démonstration : les chiffres sont fictifs</div>' : ''}
<header><div class="marque">GBK <span>Audience</span></div><div id="direct" class="direct"></div></header>
<nav id="onglets">${ONGLETS.map(([k, n]) => `<button data-o="${k}">${n}</button>`).join('')}</nav>
<div id="periodes" class="periodes">${PERIODES.map(([v, n]) => `<button data-p="${v}">${n}</button>`).join('')}</div>
<main id="contenu"><p class="vide">Chargement…</p></main>`;
const contenu = document.getElementById('contenu');

let demande = 0;
async function charger() {
  const moi = ++demande;
  app.querySelectorAll('[data-o]').forEach(b => b.setAttribute('aria-current', b.dataset.o === onglet ? 'page' : 'false'));
  app.querySelectorAll('[data-p]').forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.p) === periode));
  document.getElementById('periodes').hidden = !['apercu', 'contacts', 'photos'].includes(onglet);
  cacherBulle();
  app.querySelector('[data-o][aria-current="page"]').scrollIntoView({ block: 'nearest', inline: 'nearest' });
  contenu.classList.add('attente');
  try {
    const d = await api('/api/stats?p=' + periode);
    const plus = onglet === 'liens' ? await api('/api/liens') : onglet === 'sante' ? await api('/api/etat') : null;
    if (moi !== demande) return;
    donnees = d;
    const v = { apercu: vueApercu, contacts: vueContacts, photos: vuePhotos, liens: vueLiens, sante: vueSante, aide: vueAide }[onglet](d, plus);
    contenu.innerHTML = v.html;
    v.apres();
  } catch (e) {
    contenu.innerHTML = `<p class="vide">Impossible de charger les données (${esc(e.message)}).</p>`;
  }
  contenu.classList.remove('attente');
}
async function enDirect() {
  try {
    const d = await api('/api/direct');
    document.getElementById('direct').innerHTML = `<i class="${d.maintenant ? 'actif' : ''}"></i>${nb(d.maintenant)} en ligne`;
    document.getElementById('direct').title = d.pages.length ? 'Dernières 30 minutes : ' + d.pages.map(p => `${nomPage(p.page)} (${p.n})`).join(', ') : 'Aucune visite dans les 30 dernières minutes';
  } catch {}
}

app.addEventListener('click', e => {
  const o = e.target.closest('[data-o]'), p = e.target.closest('[data-p]');
  if (o) { onglet = o.dataset.o; charger(); }
  if (p) { periode = Number(p.dataset.p); ecrire('gbk-periode', periode); charger(); }
});
let largeur = innerWidth, minuteur;
addEventListener('resize', () => { if (innerWidth === largeur) return; largeur = innerWidth; clearTimeout(minuteur); minuteur = setTimeout(charger, 200); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && onglet === 'apercu') charger(); });
setInterval(() => { if (!document.hidden) enDirect(); }, 60000);
charger();
enDirect();
})();
